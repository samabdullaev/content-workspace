"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createRecurringPosts, repeatSchema, stopRecurrence, type RepeatInput } from "@/lib/data/recurrences";
import { brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

// Recurring posts from the editor: "Repeat" an existing post, and "Stop" a rule.
// New repeating posts from quick-create go through plan/actions.ts createItem (same helpers).

type Result = { error?: string };
const idSchema = z.string().uuid();
const REPEATABLE = ["idea", "drafting", "in_review", "approved"] as const;

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims.sub ?? null };
}

function revalidate(projectId: string, itemId?: string) {
  revalidatePath(`/projects/${projectId}/plan`);
  if (itemId) revalidatePath(`/projects/${projectId}/items/${itemId}`);
}

/** Makes this post repeat: it joins a new rule (day / week / 2 weeks / 30 days) and idea copies are planned on the other days. */
export async function repeatPost(projectId: string, itemId: string, input: RepeatInput): Promise<Result & { count?: number }> {
  const t = await getT();
  const pid = idSchema.safeParse(projectId);
  const iid = idSchema.safeParse(itemId);
  const rule = repeatSchema.safeParse(input);
  if (!pid.success || !iid.success) return { error: t("Unknown post.") };
  if (!rule.success) return { error: t(rule.error.issues[0]?.message ?? "") };

  const { supabase, userId } = await requireUser();
  if (!userId) return { error: t("Your session expired. Sign in again.") };

  const { data: item, error } = await supabase
    .from("content_items")
    .select("id, title, raw_input, rubric_id, channel_id, language, planned_for, status, recurrence_id, is_suggestion")
    .eq("id", iid.data)
    .eq("project_id", pid.data)
    .maybeSingle();
  if (error || !item) return { error: t("This post is gone. Refresh the page.") };
  if (item.recurrence_id) return { error: t("This post already repeats. Stop it first to change the days.") };
  if (item.is_suggestion || !(REPEATABLE as readonly string[]).includes(item.status)) {
    return { error: t("Only posts that aren't scheduled or published can repeat.") };
  }

  // A write-once post keeps its channels: every copy gets an idea version per channel, like the original.
  const { data: versions, error: versionsError } = await supabase
    .from("content_items")
    .select("channel_id, language")
    .eq("project_id", pid.data)
    .eq("parent_id", item.id)
    .not("channel_id", "is", null);
  if (versionsError) return { error: t("Couldn't read this post's channel versions. Try again.") };
  const extraChannels = versions.flatMap((v) => (v.channel_id && v.channel_id !== item.channel_id ? [{ id: v.channel_id, language: v.language }] : []));

  const today = brandToday();
  const startsOn = item.planned_for && item.planned_for > today ? item.planned_for : today;
  const result = await createRecurringPosts(supabase, {
    projectId: pid.data,
    userId,
    seed: { title: item.title, raw_input: item.raw_input, rubric_id: item.rubric_id, channel_id: item.channel_id, language: item.language, extraChannels },
    rule: rule.data,
    startsOn,
    existing: { id: item.id, planned_for: item.planned_for },
  });
  if (result.error) return { error: t(result.error) };
  revalidate(pid.data, item.id);
  return { count: result.count };
}

/** Stops a rule: removes its future untouched ideas (never the post you are on) and the rule itself. */
export async function stopRepeating(projectId: string, recurrenceId: string, currentItemId?: string): Promise<Result & { removed?: number }> {
  const t = await getT();
  const pid = idSchema.safeParse(projectId);
  const rid = idSchema.safeParse(recurrenceId);
  const keep = currentItemId === undefined ? undefined : idSchema.safeParse(currentItemId);
  if (!pid.success || !rid.success || (keep && !keep.success)) return { error: t("Unknown repeat.") };

  const { supabase, userId } = await requireUser();
  if (!userId) return { error: t("Your session expired. Sign in again.") };

  const result = await stopRecurrence(supabase, {
    projectId: pid.data,
    recurrenceId: rid.data,
    today: brandToday(),
    keepItemId: keep?.data,
  });
  if (result.error) return { error: t(result.error) };
  revalidate(pid.data, keep?.data);
  return { removed: result.removed };
}
