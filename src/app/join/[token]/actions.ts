"use server";

import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export type JoinState = { error?: string };

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const INVALID = "This invite is invalid or expired. Ask the owner for a new link.";

// A POST (server action), never a GET: link previews in Telegram can't accept an invite.
// accept_invite does every check (hash, expiry, single use, revocation, never owner) in one transaction.
export async function acceptInvite(_: JoinState, formData: FormData): Promise<JoinState> {
  const t = await getT();
  const token = formData.get("token");
  if (typeof token !== "string" || !TOKEN.test(token)) return { error: t(INVALID) };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) redirect(`/login?next=${encodeURIComponent(`/join/${token}`)}`);
  const { data: projectId, error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error || !projectId) return { error: t(INVALID) };
  redirect(`/projects/${projectId}/plan`);
}
