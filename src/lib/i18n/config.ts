// UI language (menus, buttons, help text), not the language posts are written in.
// Source of truth for a signed-in user: profiles.ui_language; the pb_lang cookie mirrors it for rendering
// (and holds the choice for visitors). Set by the proxy: /uz, /en, or the browser's Accept-Language.

export const LOCALES = ["en", "uz"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "pb_lang";
export const LOCALE_LABELS: Record<Locale, string> = { en: "English", uz: "Oʻzbekcha" };

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "en" || value === "uz";
}

/** Uzbek for browsers that prefer Uzbek or Russian (most of our audience reads Uzbek); English otherwise. */
export function localeFromAcceptLanguage(header: string | null): Locale {
  if (!header) return DEFAULT_LOCALE;
  const first = header
    .split(",")
    .map((part) => part.trim().split(";")[0].toLowerCase())
    .find((tag) => tag && tag !== "*");
  if (!first) return DEFAULT_LOCALE;
  return first.startsWith("uz") || first.startsWith("ru") ? "uz" : DEFAULT_LOCALE;
}

/** The Intl locale for dates in the UI language ("19-dekabr, shanba" / "Saturday 19 December"). */
export function dateLocale(locale: Locale): string {
  return locale === "uz" ? "uz-Latn" : "en-GB";
}

/** "December 2026" / "Dekabr 2026" (Intl gives Uzbek month names in lower case with a comma). */
export function monthTitle(isoDay: string, locale: Locale): string {
  const date = new Date(`${isoDay}T00:00:00Z`);
  if (locale === "en") return date.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const month = date.toLocaleDateString("uz-Latn", { month: "long", timeZone: "UTC" });
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${date.getUTCFullYear()}`;
}
