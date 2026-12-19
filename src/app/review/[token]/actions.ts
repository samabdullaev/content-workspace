"use server";

import { z } from "zod";
import { getT } from "@/lib/i18n/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type DecideResult = { ok?: "approved" | "changes_requested"; error?: string };

const input = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  itemId: z.string().uuid(),
  decision: z.enum(["approve", "request_changes"]),
  guestName: z.string().trim().min(1, "Enter your name first.").max(60, "Keep your name under 60 characters."),
  comment: z.string().trim().max(2000, "Keep the comment under 2000 characters."),
});

const MESSAGES: Record<string, string> = {
  invalid_link: "This review link has expired or was turned off. Ask for a new one.",
  invalid_name: "Enter your name first.",
  comment_required: "Tell the team what should change.",
  comment_too_long: "Keep the comment under 2000 characters.",
  not_in_scope: "This post isn't part of this review link.",
  not_in_review: "This post isn't waiting for review any more. Reload to see where it is.",
  rate_limited: "Too many actions at once. Wait a minute and try again.",
};

// Public, no login. Uses the secret key, so review_decide (SQL) re-validates everything itself in one
// transaction: the token (hash, expiry, revocation), the post's scope, and the only allowed moves
// (in_review → approved, in_review → drafting with a comment). The token is never logged.
export async function decide(args: z.input<typeof input>): Promise<DecideResult> {
  const t = await getT();
  const parsed = input.safeParse(args);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0];
    return { error: t(field === "guestName" || field === "comment" ? issue!.message : "Something's off with this link. Reload the page.") };
  }
  const { token, itemId, decision, guestName, comment } = parsed.data;
  if (decision === "request_changes" && !comment) return { error: t(MESSAGES.comment_required) };
  const { data, error } = await createAdminClient().rpc("review_decide", {
    p_token: token,
    p_item_id: itemId,
    p_decision: decision,
    p_guest_name: guestName,
    p_comment: comment,
  });
  if (error) return { error: t("Couldn't save that. Try again.") };
  if (data === "approved" || data === "changes_requested") return { ok: data };
  return { error: t(MESSAGES[data] ?? "Couldn't save that. Try again.") };
}
