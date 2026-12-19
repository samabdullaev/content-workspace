import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";

/** "19 Dec 2026" in brand time, for "market brief from …" labels. */
export function briefDateLabel(iso: string): string {
  const shifted = new Date(new Date(iso).getTime() + BRAND_UTC_OFFSET_HOURS * 3_600_000);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(shifted);
}
