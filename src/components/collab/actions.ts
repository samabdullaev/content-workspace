"use server";

import { revalidateBrandSettings } from "@/app/(app)/projects/[projectId]/settings/revalidate";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { getT } from "@/lib/i18n/server";

type Enums = Database["public"]["Enums"];
type Result<T = object> = ({ error: string } & Partial<T>) | ({ error?: undefined } & T);

const uuid = z.string().uuid();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const REVIEW_LINK_DAYS = [3, 7, 14, 30] as const;

async function session() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims.sub ?? null };
}

// ---------- review links (owners and editors; RLS + create_review_link enforce it) ----------

export type ReviewScope = { itemId: string } | { start: string; end: string };

export async function createReviewLink(
  projectId: string,
  scope: ReviewScope,
  days: number,
): Promise<Result<{ token: string }>> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success) return { error: t("Brand not found.") };
  if (!REVIEW_LINK_DAYS.includes(days as (typeof REVIEW_LINK_DAYS)[number])) return { error: t("Pick how long the link works.") };
  let args: { p_item_id: string | null; p_period_start: string | null; p_period_end: string | null };
  if ("itemId" in scope) {
    if (!uuid.safeParse(scope.itemId).success) return { error: t("Post not found.") };
    args = { p_item_id: scope.itemId, p_period_start: null, p_period_end: null };
  } else {
    if (!isoDate.safeParse(scope.start).success || !isoDate.safeParse(scope.end).success) return { error: t("Pick both dates.") };
    const span = (Date.parse(scope.end) - Date.parse(scope.start)) / 86_400_000;
    if (span < 0) return { error: t("The end date is before the start date.") };
    if (span > 30) return { error: t("A review link covers at most 31 days.") };
    args = { p_item_id: null, p_period_start: scope.start, p_period_end: scope.end };
  }
  const { supabase, userId } = await session();
  if (!userId) return { error: t("Your session expired. Sign in again.") };
  // Generated RPC types mark every argument non-null; the SQL takes null for the unused scope.
  const rpcArgs = { p_project_id: projectId, p_days: days, ...args } as Database["public"]["Functions"]["create_review_link"]["Args"];
  const { data, error } = await supabase.rpc("create_review_link", rpcArgs);
  if (error || !data) {
    return { error: error?.code === "42501" ? t("Only owners and editors can share posts for review.") : t("Couldn't create the link. Try again.") };
  }
  revalidateBrandSettings(projectId);
  return { token: data };
}

export async function revokeReviewLink(projectId: string, linkId: string): Promise<Result> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(linkId).success) return { error: t("Link not found.") };
  const { supabase } = await session();
  const { data, error } = await supabase
    .from("review_links")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", linkId)
    .eq("project_id", projectId)
    .is("revoked_at", null)
    .select("id");
  if (error) return { error: t("Couldn't revoke the link. Try again.") };
  if (!data.length) return { error: t("This link is already revoked, or you can't manage it.") };
  revalidateBrandSettings(projectId);
  return {};
}

// ---------- comments ----------

export type CommentView = {
  id: string;
  body: string;
  kind: Enums["comment_kind"];
  createdAt: string;
  authorId: string | null;
  authorName: string | null;
  guestName: string | null;
  mentions: { id: string; name: string }[];
  mine: boolean;
};

export type Mentionable = { id: string; name: string };

async function teamNames(supabase: Awaited<ReturnType<typeof createClient>>, projectId: string) {
  const { data, error } = await supabase
    .from("project_members")
    .select("user_id, profile:profiles!project_members_user_id_fkey(full_name)")
    .eq("project_id", projectId);
  if (error) throw new Error(error.message);
  return new Map(data.map((m) => [m.user_id, m.profile?.full_name ?? "Unnamed member"]));
}

export async function listComments(
  projectId: string,
  itemId: string,
): Promise<Result<{ comments: CommentView[]; team: Mentionable[] }>> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(itemId).success) return { error: t("Post not found.") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t("Your session expired. Sign in again.") };
  const [rows, names] = await Promise.all([
    supabase
      .from("item_comments")
      .select("id, body, kind, created_at, author_id, guest_name, mentions")
      .eq("project_id", projectId)
      .eq("item_id", itemId)
      .order("created_at", { ascending: true }),
    teamNames(supabase, projectId),
  ]);
  if (rows.error) return { error: t("Couldn't load comments.") };
  // Former members' names aren't readable any more (profiles_select), so they show as "Former member".
  const nameOf = (id: string) => names.get(id) ?? t("Former member");
  return {
    comments: rows.data.map((c) => ({
      id: c.id,
      body: c.body,
      kind: c.kind,
      createdAt: c.created_at,
      authorId: c.author_id,
      authorName: c.author_id ? nameOf(c.author_id) : null,
      guestName: c.guest_name,
      mentions: c.mentions.map((id) => ({ id, name: nameOf(id) })),
      mine: c.author_id === userId,
    })),
    team: [...names].filter(([id]) => id !== userId).map(([id, name]) => ({ id, name })),
  };
}

const commentInput = z.object({
  body: z.string().trim().min(1, "Write a comment first.").max(2000, "Keep it under 2000 characters."),
  mentions: z.array(z.string().uuid()).max(20),
  kind: z.enum(["comment", "changes_requested"]),
});

// Mentions are validated twice: here against the team (for a clear message) and in the database
// (guard_item_comment), which is the rule that can't be bypassed.
export async function addComment(
  projectId: string,
  itemId: string,
  input: { body: string; mentions?: string[]; kind?: Enums["comment_kind"] },
): Promise<Result> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(itemId).success) return { error: t("Post not found.") };
  const parsed = commentInput.safeParse({ body: input.body, mentions: input.mentions ?? [], kind: input.kind ?? "comment" });
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "Check the comment.") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t("Your session expired. Sign in again.") };
  const names = await teamNames(supabase, projectId);
  // Only mentions that are still in the text count.
  const mentions = [...new Set(parsed.data.mentions)].filter((id) => names.has(id) && parsed.data.body.includes(`@${names.get(id)}`));
  const { error } = await supabase.from("item_comments").insert({
    project_id: projectId,
    item_id: itemId,
    author_id: userId,
    body: parsed.data.body,
    kind: parsed.data.kind,
    mentions,
  });
  if (error) return { error: error.code === "42501" ? t("You can't comment on this post.") : t("Couldn't post the comment. Try again.") };
  return {};
}

export async function deleteComment(projectId: string, commentId: string): Promise<Result> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(commentId).success) return { error: t("Comment not found.") };
  const { supabase } = await session();
  const { data, error } = await supabase.from("item_comments").delete().eq("id", commentId).eq("project_id", projectId).select("id");
  if (error || !data.length) return { error: t("You can only delete your own comments.") };
  return {};
}

// ---------- activity ----------

export type ActivityView = {
  id: number;
  kind: Enums["item_event_kind"];
  at: string;
  who: string;
  viaLink: boolean;
  from: Enums["item_status"] | null;
  to: Enums["item_status"] | null;
};

export async function listActivity(projectId: string, itemId: string): Promise<Result<{ events: ActivityView[] }>> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(itemId).success) return { error: t("Post not found.") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t("Your session expired. Sign in again.") };
  const [rows, names] = await Promise.all([
    supabase
      .from("item_events")
      .select("id, kind, created_at, actor_id, guest_name, review_link_id, from_status, to_status")
      .eq("project_id", projectId)
      .eq("item_id", itemId)
      .order("created_at", { ascending: false })
      .limit(100),
    teamNames(supabase, projectId),
  ]);
  if (rows.error) return { error: t("Couldn't load activity.") };
  return {
    events: rows.data.map((e) => ({
      id: e.id,
      kind: e.kind,
      at: e.created_at,
      // No actor and no guest: server work such as the publisher or the Telegram bot.
      who: e.guest_name ?? (e.actor_id ? (e.actor_id === userId ? t("You") : names.get(e.actor_id) ?? t("Former member")) : "Postbrain"),
      viaLink: Boolean(e.review_link_id) || Boolean(e.guest_name),
      from: e.from_status,
      to: e.to_status,
    })),
  };
}
