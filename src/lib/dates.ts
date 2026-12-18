// Single place for "what time is it for this brand". Tashkent (UTC+5) for now;
// a per-brand timezone setting replaces this constant later.
export const BRAND_UTC_OFFSET_HOURS = 5;

export function brandNow(): Date {
  return new Date(Date.now() + BRAND_UTC_OFFSET_HOURS * 3_600_000);
}

export function brandToday(): string {
  return brandNow().toISOString().slice(0, 10);
}
