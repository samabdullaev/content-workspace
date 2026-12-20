import type { Database } from "@/lib/supabase/database.types";

type ContentLanguage = Database["public"]["Enums"]["content_language"];

// Language names as the model reads them (the UI labels in constants.ts are in their own script).
const NAMES: Record<ContentLanguage, string> = {
  en: "English",
  uz: "Uzbek (Latin script)",
  uz_cyrl: "Uzbek (Cyrillic script)",
  ru: "Russian",
};

/**
 * The brand's working language: its main content language (first in brand_profiles.languages).
 * Everything Postbrain writes for the founder about the brand (brain, rules, pillars, angles, findings)
 * is written in it, so an Uzbek brand reads its own brain in Uzbek.
 */
export function workingLanguage(languages: readonly ContentLanguage[] | null | undefined): string {
  return NAMES[languages?.[0] ?? "en"];
}

export function languageName(language: ContentLanguage): string {
  return NAMES[language];
}
