"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getT } from "@/lib/i18n/server";
import { GOAL_LABELS, REFERRAL_LABELS, ROLE_LABELS, keysOf } from "@/lib/profile-options";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export type WelcomeState = { error?: string };

// Each answer is optional; an empty dropdown is sent as "".
const optional = <T extends [string, ...string[]]>(values: T) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), z.enum(values).optional());

const answersSchema = z.object({
  role: optional(keysOf(ROLE_LABELS)),
  goal: optional(keysOf(GOAL_LABELS)),
  referralSource: optional(keysOf(REFERRAL_LABELS)),
});

/** Saves "Tell us about you" (or skips it) and marks the screen as seen. RLS: profiles_update, own row only. */
export async function finishWelcome(_: WelcomeState, formData: FormData): Promise<WelcomeState> {
  const t = await getT();
  const skip = formData.get("intent") === "skip";
  const parsed = answersSchema.safeParse({
    role: formData.get("role"),
    goal: formData.get("goal"),
    referralSource: formData.get("referralSource"),
  });
  if (!skip && !parsed.success) return { error: t("Pick an option from the list.") };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: t("Your session expired. Sign in again.") };

  const answers = skip || !parsed.success ? {} : parsed.data;
  const { data, error } = await supabase
    .from("profiles")
    .update({
      role: answers.role ?? null,
      goal: answers.goal ?? null,
      referral_source: answers.referralSource ?? null,
      onboarded_at: new Date().toISOString(),
    })
    .eq("id", userId)
    .select("id");
  if (error) {
    console.error("finishWelcome failed", error);
    return { error: t("Couldn't save. Try again, or skip for now.") };
  }
  if (data.length === 0) return { error: t("Couldn't find your profile. Sign in again.") };

  redirect(safeNext(formData.get("next")));
}
