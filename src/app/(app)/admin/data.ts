import "server-only";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * User ids from env ADMIN_USER_IDS (comma-separated). Empty or unset means nobody is an admin.
 * Ids, not emails: with email confirmation off, anyone could sign up with an unclaimed email.
 */
export function isAdminUser(userId: string | undefined | null) {
  if (!userId) return false;
  const allowed = (process.env.ADMIN_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return allowed.includes(userId);
}

const counts = z.record(z.string(), z.number());

// Shape of public.admin_traction() (supabase/migrations/20261219231500_onboarding_profile_industry.sql).
const tractionSchema = z.object({
  signups: z.number(),
  onboarded: z.number(),
  signups_by_day: z.array(z.object({ day: z.string(), count: z.number() })),
  by_referral: counts,
  by_role: counts,
  by_goal: counts,
  brands: z.number(),
  users_with_brand: z.number(),
  by_industry: counts,
  posts_published: z.number(),
  ai_actions: z.number(),
});

export type Traction = z.infer<typeof tractionSchema>;

/** Aggregate counts only. Callers must check isAdminUser first: this uses the secret key. */
export async function loadTraction(): Promise<Traction> {
  const { data, error } = await createAdminClient().rpc("admin_traction");
  if (error) throw new Error(`admin_traction failed: ${error.message}`);
  return tractionSchema.parse(data);
}
