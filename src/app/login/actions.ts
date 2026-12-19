"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/translate";
import { DEFAULT_NEXT, safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string };

const credentials = z.object({
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "Use at least 8 characters."),
});

const signUpFields = credentials.extend({
  fullName: z.string().trim().min(1, "Enter your name.").max(80),
});

// Schema messages and Supabase auth errors are English; they are translated here, at the boundary to the UI.
function firstIssue(t: T, issues: { message: string }[]) {
  const message = issues[0]?.message;
  return message ? t(message) : undefined;
}

export async function signIn(_: AuthState, formData: FormData): Promise<AuthState> {
  const t = await getT();
  const parsed = credentials.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(t, parsed.error.issues) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: t(error.message) };
  await applySavedUiLanguage(supabase, data.user.id);
  redirect(safeNext(formData.get("next")));
}

/** The user's saved UI language (profiles.ui_language) follows them to a new device: same cookie as setUiLanguage. */
async function applySavedUiLanguage(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data, error } = await supabase.from("profiles").select("ui_language").eq("id", userId).single();
  if (error) {
    // Signing in already worked; without the saved language the UI keeps the current one.
    console.error("signIn: reading profiles.ui_language failed", error.message);
    return;
  }
  if (isLocale(data.ui_language)) {
    (await cookies()).set(LOCALE_COOKIE, data.ui_language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
}

export async function signUp(_: AuthState, formData: FormData): Promise<AuthState> {
  const t = await getT();
  const parsed = signUpFields.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(t, parsed.error.issues) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName } },
  });
  if (error) return { error: t(error.message) };
  if (!data.session) {
    return { error: t("Check your inbox to confirm your email, then sign in.") };
  }
  // New accounts answer "Tell us about you" once (skippable), then continue where they were going.
  const next = safeNext(formData.get("next"));
  redirect(next === DEFAULT_NEXT ? "/welcome" : `/welcome?next=${encodeURIComponent(next)}`);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
