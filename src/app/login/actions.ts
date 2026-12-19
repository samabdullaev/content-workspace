"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string };

const credentials = z.object({
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "Use at least 8 characters."),
});

const signUpFields = credentials.extend({
  fullName: z.string().trim().min(1, "Enter your name.").max(80),
});

// Only app pages under /projects, or an invite link (/join/ + a 43-char base64url token, nothing after).
// The returned value itself is checked, after URL normalisation, so inputs like "/.//evil.com"
// (which normalise to "//evil.com") fall back.
const SAFE_NEXT = /^(?:\/projects(\/[A-Za-z0-9._~\-/]*)?|\/join\/[A-Za-z0-9_-]{43})$/;

function safeNext(value: FormDataEntryValue | null): string {
  const fallback = "/projects";
  if (typeof value !== "string") return fallback;
  const base = "http://postbrain.local";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return fallback;
  }
  if (url.origin !== base || url.pathname.includes("//")) return fallback;
  return SAFE_NEXT.test(url.pathname) ? url.pathname + url.search : fallback;
}

export async function signIn(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = credentials.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: error.message };
  redirect(safeNext(formData.get("next")));
}

export async function signUp(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signUpFields.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName } },
  });
  if (error) return { error: error.message };
  if (!data.session) {
    return { error: "Check your inbox to confirm your email, then sign in." };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
