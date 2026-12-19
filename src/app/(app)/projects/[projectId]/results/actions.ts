"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError } from "@/lib/ai/client";
import { brandToday } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { runResultsReview, type Observation } from "./review";
import { METRIC_KEYS } from "./stats";

type Result = { error?: string };

const uuid = z.string().uuid();
const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const count = z.number().int("Whole numbers only.").min(0, "Numbers can't be negative.").max(1_000_000_000, "That number is too big.").nullable();

const resultsSchema = z.object({
  views: count,
  reactions: count,
  shares: count,
  comments: count,
  clicks: count,
  leads: count,
  felt_right: z.boolean().nullable(),
  note: z.string().trim().max(500, "Keep the note under 500 characters.").nullable(),
});
export type ResultsInput = z.input<typeof resultsSchema>;

async function editor(projectId: string) {
  const [supabase, t] = await Promise.all([createClient(), getT()]);
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return { error: t("Your session expired. Sign in again.") } as const;
  const { data: member, error } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { error: error.message } as const;
  if (member?.role !== "owner" && member?.role !== "editor") return { error: t("Only owners and editors can log results.") } as const;
  return { supabase, userId } as const;
}

function refresh(projectId: string) {
  revalidatePath(`/projects/${projectId}/results`);
}

/** Adds one capture for a published post. Rows, not updates: earlier captures stay as history. */
export async function logResults(projectId: string, itemId: string, input: ResultsInput): Promise<Result> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(itemId).success) return { error: t("Invalid post.") };
  const parsed = resultsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0] && t(parsed.error.issues[0].message) };
  const values = parsed.data;
  const note = values.note || null;
  if (METRIC_KEYS.every((k) => values[k] === null) && values.felt_right === null && !note) {
    return { error: t("Enter at least one number.") };
  }

  const auth = await editor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { data: item, error: itemError } = await auth.supabase
    .from("content_items")
    .select("status")
    .eq("id", itemId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (itemError) return { error: itemError.message };
  if (!item) return { error: t("Post not found.") };
  if (item.status !== "published") return { error: t("Only published posts have results.") };

  const { error } = await auth.supabase.from("post_metrics").insert({ project_id: projectId, item_id: itemId, ...values, note });
  if (error) return { error: error.message };
  refresh(projectId);
  return {};
}

const subscribersSchema = z.number().int("Whole numbers only.").min(0, "Can't be negative.").max(1_000_000_000, "That number is too big.");

/** Today's channel size. One row per channel per day; logging again the same day corrects it. */
export async function saveSubscribers(projectId: string, channelId: string, subscribers: number): Promise<Result> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(channelId).success) return { error: t("Invalid channel.") };
  const parsed = subscribersSchema.safeParse(subscribers);
  if (!parsed.success) return { error: parsed.error.issues[0] && t(parsed.error.issues[0].message) };
  const auth = await editor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { error } = await auth.supabase
    .from("channel_snapshots")
    .upsert({ project_id: projectId, channel_id: channelId, captured_on: brandToday(), subscribers: parsed.data }, { onConflict: "channel_id,captured_on" });
  if (error) return { error: error.message };
  refresh(projectId);
  return {};
}

// ---------- "What worked" ----------

export type { Observation } from "./review";

/** Sends the computed facts to Claude, returns observations, and files proposed rules for Brand brain. */
export async function reviewWhatWorked(
  projectId: string,
  month: string,
): Promise<Result & { observations?: Observation[]; proposed?: number }> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !monthSchema.safeParse(month).success) return { error: t("Invalid month.") };
  const auth = await editor(projectId);
  if ("error" in auth) return { error: auth.error };

  try {
    const outcome = await runResultsReview({ db: auth.supabase, projectId, month, payer: { userId: auth.userId } });
    if ("error" in outcome) return { error: outcome.error };
    if (outcome.proposed > 0) {
      revalidatePath(`/projects/${projectId}/brain`);
    }
    return { observations: outcome.observations, proposed: outcome.proposed };
  } catch (error) {
    if (error instanceof AiError) return { error: t(error.message) };
    throw error;
  }
}
