// Phrases that make a post read as machine-written. Used in prompts (avoid) and in the
// deterministic draft check (flag). Uzbek seed list: docs/research/telegram/creators-experts.md.
export const AI_PHRASES: { phrase: string; language: "en" | "uz" }[] = [
  { phrase: "in today's fast-paced world", language: "en" },
  { phrase: "let's dive in", language: "en" },
  { phrase: "dive deep", language: "en" },
  { phrase: "game-changer", language: "en" },
  { phrase: "unlock your potential", language: "en" },
  { phrase: "elevate your", language: "en" },
  { phrase: "in the ever-evolving", language: "en" },
  { phrase: "it's important to note", language: "en" },
  { phrase: "in conclusion", language: "en" },
  { phrase: "are you ready to", language: "en" },
  { phrase: "bugungi kunda", language: "uz" },
  { phrase: "zamonaviy dunyoda", language: "uz" },
  { phrase: "tez o'zgaruvchan davrda", language: "uz" },
  { phrase: "muhim ahamiyatga ega", language: "uz" },
  { phrase: "katta rol o'ynaydi", language: "uz" },
  { phrase: "shuni ta'kidlash joizki", language: "uz" },
  { phrase: "xulosa qilib aytganda", language: "uz" },
  { phrase: "yakun o'rnida", language: "uz" },
  { phrase: "keling, birgalikda ko'rib chiqamiz", language: "uz" },
  { phrase: "chuqur sho'ng'iymiz", language: "uz" },
  { phrase: "o'yin qoidalarini o'zgartiruvchi", language: "uz" },
  { phrase: "salohiyatingizni to'liq oching", language: "uz" },
  { phrase: "beqiyos imkoniyat", language: "uz" },
  { phrase: "noyob imkoniyat", language: "uz" },
  { phrase: "inqilobiy yechim", language: "uz" },
  { phrase: "yangi bosqichga olib chiqing", language: "uz" },
  { phrase: "unda bu post aynan siz uchun", language: "uz" },
];

// Uzbek apostrophe variants are normalised before matching, so "o‘" "oʻ" "o'" "o`" all match.
export function normaliseApostrophes(text: string) {
  return text.replace(/[ʻʼ‘’`´]/g, "'").toLowerCase();
}

export function findAiPhrases(text: string): string[] {
  const haystack = normaliseApostrophes(text);
  return AI_PHRASES.filter(({ phrase }) => haystack.includes(normaliseApostrophes(phrase))).map((p) => p.phrase);
}

// Visible placeholders the AI leaves for missing facts, like [vaqt] or [speaker name].
// One definition for the editor checks and the publish guards.
const SLOT_PATTERN = /\[[^\]\n]{1,40}\](?!\()/g; // [slot], but not the text of a [link](url)

export type Slot = { text: string; index: number };

export function findSlots(text: string): Slot[] {
  return Array.from(text.matchAll(SLOT_PATTERN), (m) => ({ text: m[0], index: m.index }));
}

const SLOT_CONTEXT = 24;

/**
 * The draft with each [slot] replaced by what the founder wrote in its place, found by the text around the slot.
 * Learning from an edit compares the founder's version with this, so filling a slot (a fact, not a style choice)
 * never looks like an edit. A slot whose surroundings were rewritten stays as it is.
 */
export function fillSlotsFrom(draft: string, edited: string): string {
  const lineEnd = (text: string, from: number) => (text.indexOf("\n", from) === -1 ? text.length : text.indexOf("\n", from));
  let out = "";
  let last = 0;
  let searchFrom = 0;
  for (const slot of findSlots(draft)) {
    const end = slot.index + slot.text.length;
    // Context on the slot's own line only: the founder may have rewritten the lines around it.
    const before = draft.slice(Math.max(last, slot.index - SLOT_CONTEXT), slot.index).split("\n").pop() ?? "";
    const after = draft.slice(end, end + SLOT_CONTEXT).split("[")[0].split("\n")[0];
    let start = -1;
    let stop = -1;
    if (before) {
      const at = edited.indexOf(before, searchFrom);
      if (at !== -1) {
        start = at + before.length;
        stop = after ? edited.indexOf(after, start) : lineEnd(edited, start);
      }
    } else if (after) {
      stop = edited.indexOf(after, searchFrom);
      if (stop !== -1) start = Math.max(searchFrom, edited.lastIndexOf("\n", stop - 1) + 1);
    }
    const filled = start !== -1 && stop !== -1 && stop >= start ? edited.slice(start, stop) : null;
    const ok = filled !== null && filled.trim().length > 0 && filled.length <= 200 && !filled.includes("\n");
    out += draft.slice(last, slot.index) + (ok ? filled : slot.text);
    if (ok) searchFrom = stop;
    last = end;
  }
  return out + draft.slice(last);
}

/** Where each AI-sounding phrase first appears in the text (same normalisation as findAiPhrases). */
export function locateAiPhrases(text: string): Slot[] {
  const haystack = normaliseApostrophes(text);
  return findAiPhrases(text).map((phrase) => ({ text: phrase, index: haystack.indexOf(normaliseApostrophes(phrase)) }));
}

export type AppliedFix = { from: string; to: string };

/**
 * The AI draft with the Check with brain fixes the founder applied, in order. Learning compares the final text
 * with this, so a fix the brain suggested (from its own rules) never comes back as a "new rule from your edit".
 * A fix whose text is no longer in the draft is skipped.
 */
export function applyFixes(draft: string, fixes: AppliedFix[]): string {
  // A function replacer inserts `to` literally (a plain string would treat $& and $1 in it as patterns).
  // Each fix is capped at 2,000 chars and the list at 30 (recordAppliedFix), so the baseline stays bounded.
  return fixes.reduce((text, f) => (f.from && text.includes(f.from) ? text.replace(f.from, () => f.to) : text), draft);
}
