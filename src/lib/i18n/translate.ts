import type { Locale } from "./config";
import { UZ } from "./uz";

// Strings are keyed by their English text: t("Calendar"). English needs no dictionary, and a string nobody has
// translated yet shows in English instead of breaking. Variables: t("{count} ideas", { count: 7 }).

export type Vars = Record<string, string | number>;
export type T = (text: string, vars?: Vars) => string;

function fill(text: string, vars?: Vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export function makeT(locale: Locale): T {
  if (locale === "en") return fill;
  return (text, vars) => fill(UZ[text] ?? text, vars);
}
