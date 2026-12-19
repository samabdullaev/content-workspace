"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

type Result<T = object> = ({ error: string } & Partial<T>) | ({ error?: undefined } & T);

const uuid = z.string().uuid();
const input = z.object({ role: z.enum(["editor", "reviewer"]), days: z.union([z.literal(1), z.literal(7), z.literal(14)]) });

// The owner check, token generation and hashing all happen in create_project_invite (SQL).
// The raw token comes back once and is never stored.
export async function createInvite(projectId: string, role: string, days: number): Promise<Result<{ token: string }>> {
  if (!uuid.safeParse(projectId).success) return { error: "Brand not found." };
  const parsed = input.safeParse({ role, days });
  if (!parsed.success) return { error: "Pick a role and how long the link works." };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) return { error: "Your session expired. Sign in again." };
  const { data, error } = await supabase.rpc("create_project_invite", {
    p_project_id: projectId,
    p_role: parsed.data.role,
    p_days: parsed.data.days,
  });
  if (error || !data) return { error: error?.code === "42501" ? "Only the owner can invite people." : "Couldn't create the invite. Try again." };
  revalidatePath(`/projects/${projectId}/settings`);
  return { token: data };
}

export async function revokeInvite(projectId: string, inviteId: string): Promise<Result> {
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(inviteId).success) return { error: "Invite not found." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId)
    .eq("project_id", projectId)
    .is("revoked_at", null)
    .is("used_at", null)
    .select("id");
  if (error) return { error: "Couldn't revoke the invite. Try again." };
  if (!data.length) return { error: "This invite was already used or revoked." };
  revalidatePath(`/projects/${projectId}/settings`);
  return {};
}
