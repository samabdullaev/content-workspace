"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { CAMPAIGN_SYSTEM, campaignChainSchema } from "@/lib/ai/prompts/campaign";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type Result = { error?: string; ok?: boolean };

function campaignsPath(projectId: string) {
  return `/projects/${projectId}/campaigns`;
}

const campaignSchema = z.object({
  name: z.string().trim().min(1, "Give it a name.").max(120),
  type: z.enum(Constants.public.Enums.campaign_type),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  time: z.string().regex(/^\d{2}:\d{2}$/).or(z.literal("")),
  details: z.string().trim().max(4000),
});

export async function createCampaign(projectId: string, _: Result, formData: FormData): Promise<Result> {
  const parsed = campaignSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { name, type, date, time, details } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("campaigns").insert({
    project_id: projectId,
    name,
    type,
    // Stored as the local wall-clock time; the brand's timezone setting comes later.
    starts_at: `${date}T${time || "00:00"}:00Z`,
    details: details || null,
  });
  if (error) return { error: error.message };
  revalidatePath(campaignsPath(projectId));
  return { ok: true };
}

export async function deleteCampaign(projectId: string, campaignId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("campaigns").delete().eq("id", campaignId).eq("project_id", projectId);
  if (error) throw new Error(error.message);
  revalidatePath(campaignsPath(projectId));
}

function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function planChain(projectId: string, campaignId: string): Promise<Result> {
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims.sub;
    if (!userId) return { error: "Your session expired. Sign in again." };

    const { data: campaign, error } = await supabase
      .from("campaigns")
      .select("id, name, type, starts_at, details")
      .eq("id", campaignId)
      .eq("project_id", projectId)
      .single();
    if (error) return { error: "Campaign not found." };

    const context = await loadBrandContext(projectId);
    if (!context.onboarded) return { error: "Set up the brand brain first." };

    const eventDay = campaign.starts_at.slice(0, 10);
    const result = await generate({
      action: "campaign_chain",
      userId,
      projectId,
      system: CAMPAIGN_SYSTEM,
      prompt: `${context.text}

<campaign>
Name: ${campaign.name}
Type: ${campaign.type}
Date: ${eventDay}${campaign.starts_at.slice(11, 16) !== "00:00" ? `, ${campaign.starts_at.slice(11, 16)}` : ""}
Details: ${campaign.details ?? "(none)"}
</campaign>

Plan the chain of posts.`,
      schema: campaignChainSchema,
    });

    const rubricByName = new Map(context.rubrics.map((r) => [r.name.toLowerCase(), r]));
    const fallbackChannel = context.channels.find((c) => c.platform === "telegram")?.id ?? context.channels[0]?.id ?? null;
    const rows = result.posts
      .filter((p) => p.offset_days >= -14 && p.offset_days <= 7)
      .sort((a, b) => a.offset_days - b.offset_days)
      .map((p) => {
        const rubric = rubricByName.get(p.rubric_name.toLowerCase());
        return {
          project_id: projectId,
          campaign_id: campaignId,
          rubric_id: rubric?.id ?? null,
          channel_id: rubric?.channel_id ?? fallbackChannel,
          title: p.title.slice(0, 200),
          raw_input: p.angle,
          planned_for: addDays(eventDay, p.offset_days),
          source: "campaign" as const,
          is_suggestion: true,
          created_by: userId,
        };
      });
    if (rows.length === 0) return { error: "No posts were proposed. Add more details and try again." };

    const clear = await supabase.from("content_items").delete().eq("campaign_id", campaignId).eq("is_suggestion", true);
    if (clear.error) return { error: clear.error.message };
    const insert = await supabase.from("content_items").insert(rows);
    if (insert.error) return { error: insert.error.message };

    revalidatePath(campaignsPath(projectId));
    return { ok: true };
  } catch (err) {
    if (err instanceof AiError) return { error: err.message };
    throw err;
  }
}

const idsSchema = z.array(z.string().uuid()).max(30);

export async function acceptChain(projectId: string, campaignId: string, ids: string[]): Promise<Result> {
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success || parsed.data.length === 0) return { error: "Nothing selected." };
  const supabase = await createClient();
  const accept = await supabase
    .from("content_items")
    .update({ is_suggestion: false })
    .eq("project_id", projectId)
    .eq("campaign_id", campaignId)
    .eq("is_suggestion", true)
    .in("id", parsed.data);
  if (accept.error) return { error: accept.error.message };
  const discard = await supabase.from("content_items").delete().eq("campaign_id", campaignId).eq("is_suggestion", true);
  if (discard.error) return { error: discard.error.message };
  revalidatePath(campaignsPath(projectId));
  revalidatePath(`/projects/${projectId}/plan`);
  return { ok: true };
}

export async function discardChain(projectId: string, campaignId: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("content_items")
    .delete()
    .eq("project_id", projectId)
    .eq("campaign_id", campaignId)
    .eq("is_suggestion", true);
  if (error) return { error: error.message };
  revalidatePath(campaignsPath(projectId));
  return { ok: true };
}
