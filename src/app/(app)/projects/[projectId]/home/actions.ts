"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { cancelSchedule, draftOptions, publishNow, schedulePost } from "../items/[itemId]/actions";
import { proposeMonth } from "../plan/actions";

type Result = { error?: string };

const uuid = z.string().uuid();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date.");

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  return { supabase, userId };
}

// Home shows items from every other screen, so every change here refreshes Home and Plan together.
function refresh(projectId: string, itemId?: string) {
  revalidatePath(`/projects/${projectId}/home`);
  revalidatePath(`/projects/${projectId}/plan`);
  if (itemId) revalidatePath(`/projects/${projectId}/items/${itemId}`);
}

function badIds(projectId: string, itemId?: string) {
  return !uuid.safeParse(projectId).success || (itemId !== undefined && !uuid.safeParse(itemId).success);
}

type Status = "idea" | "drafting" | "in_review" | "approved";

// Moves a post between workflow states, only if it is still in the state the user saw.
async function transition(projectId: string, itemId: string, from: Status, to: Status, staleMessage: string): Promise<Result> {
  if (badIds(projectId, itemId)) return { error: "Invalid post." };
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "Your session expired. Sign in again." };
  const { data, error } = await supabase
    .from("content_items")
    .update({ status: to })
    .eq("id", itemId)
    .eq("project_id", projectId)
    .eq("status", from)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: staleMessage };
  refresh(projectId, itemId);
  return {};
}

export async function approveItem(projectId: string, itemId: string): Promise<Result> {
  return transition(projectId, itemId, "in_review", "approved", "This post is no longer waiting for review.");
}

/** Undo of approve: back to review, allowed for reviewers too (DB guard). */
export async function unapproveItem(projectId: string, itemId: string): Promise<Result> {
  return transition(projectId, itemId, "approved", "in_review", "This post has moved on and can't be undone here.");
}

export async function sendBackItem(projectId: string, itemId: string): Promise<Result> {
  return transition(projectId, itemId, "in_review", "drafting", "This post is no longer waiting for review.");
}

export async function returnToReview(projectId: string, itemId: string): Promise<Result> {
  return transition(projectId, itemId, "drafting", "in_review", "This post has moved on and can't be undone here.");
}

const notesSchema = z.string().trim().min(1, "Write a few notes first.").max(20_000);

export async function saveNotes(projectId: string, itemId: string, notes: string): Promise<Result> {
  if (badIds(projectId, itemId)) return { error: "Invalid post." };
  const parsed = notesSchema.safeParse(notes);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "Your session expired. Sign in again." };
  const { data, error } = await supabase
    .from("content_items")
    .update({ raw_input: parsed.data })
    .eq("id", itemId)
    .eq("project_id", projectId)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Post not found." };
  refresh(projectId, itemId);
  return {};
}

/** Runs the editor's "Write drafts" in place, from the notes already saved on the post. */
export async function writeDrafts(projectId: string, itemId: string): Promise<Result> {
  if (badIds(projectId, itemId)) return { error: "Invalid post." };
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "Your session expired. Sign in again." };
  const { data: item, error } = await supabase
    .from("content_items")
    .select("raw_input")
    .eq("id", itemId)
    .eq("project_id", projectId)
    .single();
  if (error) return { error: "Post not found." };
  const result = await draftOptions(projectId, itemId, item.raw_input ?? "");
  if (result.error) return result;
  refresh(projectId, itemId);
  return {};
}

const movesSchema = z
  .array(z.object({ id: uuid, planned_for: isoDate.nullable() }))
  .min(1, "Nothing to move.")
  .max(100);

/** Sets planned_for on one or more posts. Each move carries its own date so Undo can restore mixed dates. */
export async function moveItems(projectId: string, moves: { id: string; planned_for: string | null }[]): Promise<Result> {
  if (badIds(projectId)) return { error: "Invalid brand." };
  const parsed = movesSchema.safeParse(moves);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "Your session expired. Sign in again." };
  for (const move of parsed.data) {
    const { error } = await supabase
      .from("content_items")
      .update({ planned_for: move.planned_for })
      .eq("id", move.id)
      .eq("project_id", projectId);
    if (error) return { error: error.message };
  }
  refresh(projectId);
  return {};
}

export async function archiveItem(projectId: string, itemId: string): Promise<Result> {
  if (badIds(projectId, itemId)) return { error: "Invalid post." };
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "Your session expired. Sign in again." };
  const { data, error } = await supabase
    .from("content_items")
    .update({ status: "archived" })
    .eq("id", itemId)
    .eq("project_id", projectId)
    .in("status", ["idea", "drafting", "in_review", "approved"])
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Only posts that aren't scheduled or published can be archived." };
  refresh(projectId, itemId);
  return {};
}

const ideaSchema = z.object({
  title: z.string().trim().min(1, "Give the idea a title.").max(200),
  planned_for: isoDate,
});

export async function addIdea(projectId: string, title: string, plannedFor: string): Promise<Result> {
  if (badIds(projectId)) return { error: "Invalid brand." };
  const parsed = ideaSchema.safeParse({ title, planned_for: plannedFor });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "Your session expired. Sign in again." };
  const { error } = await supabase.from("content_items").insert({
    project_id: projectId,
    title: parsed.data.title,
    planned_for: parsed.data.planned_for,
    source: "team",
    created_by: userId,
  });
  if (error) return { error: error.message };
  refresh(projectId);
  return {};
}

export async function resolveProposedRule(projectId: string, ruleId: string, accept: boolean): Promise<Result> {
  if (badIds(projectId) || !uuid.safeParse(ruleId).success) return { error: "Invalid rule." };
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "Your session expired. Sign in again." };
  const { data, error } = await supabase
    .from("brand_rules")
    .update({ status: accept ? "active" : "dismissed" })
    .eq("id", ruleId)
    .eq("project_id", projectId)
    .eq("status", "proposed")
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "This rule was already handled." };
  revalidatePath(`/projects/${projectId}/home`);
  revalidatePath(`/projects/${projectId}/brain`);
  return {};
}

// The item editor's publish actions don't refresh Home, so Home calls them through these wrappers.
export async function publishFromHome(projectId: string, itemId: string): Promise<Result & { url?: string }> {
  if (badIds(projectId, itemId)) return { error: "Invalid post." };
  const result = await publishNow(projectId, itemId);
  refresh(projectId, itemId);
  return result;
}

export async function scheduleFromHome(projectId: string, itemId: string, when: string): Promise<Result> {
  if (badIds(projectId, itemId)) return { error: "Invalid post." };
  const result = await schedulePost(projectId, itemId, when);
  if (!result.error) refresh(projectId, itemId);
  return result;
}

export async function cancelFromHome(projectId: string, itemId: string): Promise<Result> {
  if (badIds(projectId, itemId)) return { error: "Invalid post." };
  const result = await cancelSchedule(projectId, itemId);
  if (!result.error) refresh(projectId, itemId);
  return result;
}

/** "Plan the rest of the month" from Home: proposes AI ideas for the brand's current month (reviewed on Plan). */
export async function planRestOfMonth(projectId: string): Promise<{ error?: string; count?: number }> {
  if (badIds(projectId)) return { error: "Invalid brand." };
  const result = await proposeMonth(projectId, brandToday().slice(0, 7));
  if (!result.error) revalidatePath(`/projects/${projectId}/home`);
  return result;
}
