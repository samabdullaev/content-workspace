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

/** Where each AI-sounding phrase first appears in the text (same normalisation as findAiPhrases). */
export function locateAiPhrases(text: string): Slot[] {
  const haystack = normaliseApostrophes(text);
  return findAiPhrases(text).map((phrase) => ({ text: phrase, index: haystack.indexOf(normaliseApostrophes(phrase)) }));
}
