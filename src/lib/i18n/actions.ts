"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isLocale, LOCALE_COOKIE } from "./config";

/** Switches the app's own words (not post language). Saved on the profile, so it follows the user to other devices. */
export async function setUiLanguage(locale: string): Promise<{ error?: string }> {
  if (!isLocale(locale)) return { error: "Unknown language." };
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (userId) {
    const { error } = await supabase.from("profiles").update({ ui_language: locale }).eq("id", userId);
    if (error) return { error: error.message };
  }
  refresh();
  return {};
}
