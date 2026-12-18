// The brand's current month, as plain YYYY-MM-DD strings (brand day from src/lib/dates.ts).
export function monthBounds(today: string) {
  const [y, m] = today.split("-").map(Number);
  const start = `${today.slice(0, 7)}-01`;
  const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
  return { start, end, label };
}

/** `count` dates spread evenly from `from` to `to` (inclusive). */
export function spreadDates(from: string, to: string, count: number) {
  const a = Date.parse(`${from}T00:00:00Z`);
  const span = Math.round((Date.parse(`${to}T00:00:00Z`) - a) / 86_400_000);
  return Array.from({ length: count }, (_, i) => {
    const day = count === 1 ? Math.floor(span / 2) : Math.round((span * i) / (count - 1));
    return new Date(a + day * 86_400_000).toISOString().slice(0, 10);
  });
}
