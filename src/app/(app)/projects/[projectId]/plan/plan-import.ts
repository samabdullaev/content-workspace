// Parses a plan pasted from Google Sheets / Excel (tab-separated rows): date, title, rubric (optional), notes (optional).
// Pure, so the dialog previews exactly what importPlan will receive.
import { makeT, type T } from "@/lib/i18n/translate";
import type { Rubric } from "./plan-rules";

export type ParsedRow = {
  line: number;
  title: string;
  planned_for: string | null;
  rubric_id: string | null;
  rubricName: string | null;
  notes: string | null;
  /** Blocks the row: it isn't imported. */
  error?: string;
  /** Imported, but something was dropped. */
  warning?: string;
};

export const MAX_IMPORT_ROWS = 200;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function iso(y: number, m: number, d: number) {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date.toISOString().slice(0, 10);
}

/** Accepts 2026-12-21, 21.12.2026, 21/12/2026 (day first; 12/21/2026 when the second number can only be a day), 21 Dec 2026, Dec 21 2026. */
export function parseDate(raw: string, today: string): string | null {
  const s = raw.trim().replace(/,/g, " ").replace(/\s+/g, " ");
  if (!s) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?$/.exec(s);
  if (m) {
    const year = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : +today.slice(0, 4);
    const [a, b] = [+m[1], +m[2]];
    return b > 12 && a <= 12 ? iso(year, a, b) : iso(year, b, a);
  }
  m = /^(\d{1,2}) ([a-z]+)\.?(?: (\d{4}))?$/i.exec(s);
  if (m) {
    const month = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1;
    return month ? iso(m[3] ? +m[3] : +today.slice(0, 4), month, +m[1]) : null;
  }
  m = /^([a-z]+)\.? (\d{1,2})(?: (\d{4}))?$/i.exec(s);
  if (m) {
    const month = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1;
    return month ? iso(m[3] ? +m[3] : +today.slice(0, 4), month, +m[2]) : null;
  }
  return null;
}

/** Pass the UI's `t` so row errors and warnings show in the user's language (English when omitted). */
export function parsePastedPlan(text: string, rubrics: Rubric[], today: string, t: T = makeT("en")): ParsedRow[] {
  const byName = new Map(rubrics.map((r) => [r.name.trim().toLowerCase(), r]));
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const rows: ParsedRow[] = [];
  lines.forEach((raw, index) => {
    if (!raw.trim()) return;
    const cells = raw.split("\t").map((c) => c.trim());
    const [dateCell = "", titleCell = "", rubricCell = "", ...rest] = cells;
    // A header row ("Date  Title  Rubric  Notes") is skipped.
    if (rows.length === 0 && /date|sana|дата/i.test(dateCell) && !parseDate(dateCell, today)) return;
    const notes = rest.filter(Boolean).join(" · ") || null;
    const planned_for = parseDate(dateCell, today);
    const rubric = rubricCell ? byName.get(rubricCell.toLowerCase()) : undefined;
    const row: ParsedRow = {
      line: index + 1,
      title: titleCell.slice(0, 200),
      planned_for,
      rubric_id: rubric?.id ?? null,
      rubricName: rubricCell || null,
      notes: notes ? notes.slice(0, 20_000) : null,
    };
    if (cells.length < 2) row.error = t("Needs at least a date and a title, separated by a tab");
    else if (!titleCell) row.error = t("No title");
    else if (!planned_for) row.error = t("Can't read the date “{date}”", { date: dateCell });
    else if (planned_for < today) row.error = t("This date has passed");
    else if (rubricCell && !rubric) row.warning = t("No rubric called “{name}”: imported without one", { name: rubricCell });
    else if (titleCell.length > 200) row.warning = t("Title cut to 200 characters");
    rows.push(row);
  });
  return rows;
}
