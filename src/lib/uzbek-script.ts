// Uzbek script conversion in code (no AI): current Latin (1995, with ʻ U+02BB and ʼ U+02BC),
// Cyrillic, and the 2026 Latin alphabet (Law ZRU-1184, in force 22 Apr 2027: sh→ş, ch→ç, gʻ→ğ, oʻ→ö,
// sʼh→sh; source: gov.uz/en/nurota/pages/yangilangan-alifbo). Rules follow the official 1995 spelling:
// е/ё/ю/я read as ye/yo/yu/ya at a word start and after vowels, ц is "s" at a word start or after a
// consonant and "ts" after a vowel, ъ is the tutuq belgisi ʼ, ь is dropped. Loanwords that the rules
// can't decide (litsey ⇄ лицей, sentabr ⇄ сентябрь) are in EXCEPTIONS.
//
// Self-contained on purpose (no imports), so `node --test` can run it directly.

export type UzScript = "latn" | "cyrl" | "latn2026";

export const UZ_SCRIPT_LABELS: Record<UzScript, string> = {
  latn: "Lotin",
  cyrl: "Кирилл",
  latn2026: "2026",
};

export type ConvertOptions = {
  /** Source script. Pass it when known: 2026 "sh" (s + h) and 1995 "sh" (ş) read differently. Default: detectUzScript(text). */
  from?: UzScript;
  to: UzScript;
  /** Terms kept exactly as written (the Library glossary), matched as whole words, any case. */
  keep?: readonly string[];
};

const OKINA = "\u02BB"; // ʻ in oʻ, gʻ
const TUTUQ = "\u02BC"; // ʼ tutuq belgisi
const APOSTROPHES = "'ʻʼ‘’`´";
const APOSTROPHE_CLASS = "'ʻʼ‘’`´";

// ---------- exceptions: loanwords the letter rules get wrong ----------

type Exception = {
  latn: string;
  cyrl: string;
  /** The word may continue with suffixes (litseyda → лицейда). Otherwise whole word only. */
  prefix?: boolean;
  /** Cyrillic gets a ь when the word ends right after the stem (sentabr → сентябрь). */
  soft?: boolean;
};

const EXCEPTIONS: Exception[] = [
  // months: Uzbek Cyrillic keeps the ь and the я
  { latn: "yanvar", cyrl: "январ", prefix: true, soft: true },
  { latn: "fevral", cyrl: "феврал", prefix: true, soft: true },
  { latn: "aprel", cyrl: "апрел", prefix: true, soft: true },
  { latn: "iyun", cyrl: "июн", prefix: true, soft: true },
  { latn: "iyul", cyrl: "июл", prefix: true, soft: true },
  { latn: "sentabr", cyrl: "сентябр", prefix: true, soft: true },
  { latn: "oktabr", cyrl: "октябр", prefix: true, soft: true },
  { latn: "noyabr", cyrl: "ноябр", prefix: true, soft: true },
  { latn: "dekabr", cyrl: "декабр", prefix: true, soft: true },
  // ц written as s or ts in Latin
  { latn: "litsey", cyrl: "лицей", prefix: true },
  { latn: "litsenziya", cyrl: "лицензия", prefix: true },
  { latn: "konsert", cyrl: "концерт", prefix: true },
  { latn: "konsepsiya", cyrl: "концепция", prefix: true },
  { latn: "funksiya", cyrl: "функция", prefix: true },
  { latn: "aksiya", cyrl: "акция", prefix: true },
  { latn: "fraksiya", cyrl: "фракция", prefix: true },
  { latn: "stansiya", cyrl: "станция", prefix: true },
  { latn: "provinsiya", cyrl: "провинция", prefix: true },
  { latn: "prinsip", cyrl: "принцип", prefix: true },
  { latn: "sement", cyrl: "цемент", prefix: true },
  { latn: "sentr", cyrl: "центр", prefix: true },
  { latn: "kansler", cyrl: "канцлер", prefix: true },
  { latn: "sirk", cyrl: "цирк" },
  { latn: "sirkda", cyrl: "циркда" },
  // ь before a vowel in Russian loans
  { latn: "pyesa", cyrl: "пьеса", prefix: true },
  { latn: "kompyuter", cyrl: "компьютер", prefix: true },
  { latn: "medalyon", cyrl: "медальон", prefix: true },
];

// Longest first, so "sentr" never wins over a longer stem.
const EXCEPTIONS_BY_LATN = [...EXCEPTIONS].sort((a, b) => b.latn.length - a.latn.length);
const EXCEPTIONS_BY_CYRL = [...EXCEPTIONS].sort((a, b) => b.cyrl.length - a.cyrl.length);

// ---------- letters ----------

const LATN_TO_CYRL: Record<string, string> = {
  a: "а", b: "б", d: "д", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н",
  o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", y: "й", z: "з",
};

const CYRL_TO_LATN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", ғ: `g${OKINA}`, д: "d", ж: "j", з: "z", и: "i", й: "y", к: "k",
  қ: "q", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ў: `o${OKINA}`,
  ф: "f", х: "x", ҳ: "h", ч: "ch", ш: "sh", ё: "yo", ю: "yu", я: "ya", э: "e",
  // Russian-only letters, for loans typed in Cyrillic
  щ: "sh", ы: "i",
};

const CYRL_VOWELS = new Set("аеёиоуўэюяы");

const isUpper = (ch: string) => ch !== ch.toLowerCase() && ch === ch.toUpperCase();
const isLetter = (ch: string | undefined) => ch !== undefined && /\p{L}/u.test(ch);

/** All letters uppercase, and more than one of them (so "Oʻ" in a sentence is not shouting). */
function isAllCaps(word: string) {
  const letters = [...word].filter((c) => isLetter(c) && c !== OKINA && c !== TUTUQ);
  return letters.length > 1 && letters.every(isUpper);
}

/** Copy the case of a source letter onto a converted letter or digraph ("Sh" in a word, "SH" in caps). */
function withCase(out: string, sourceUpper: boolean, allCaps: boolean) {
  if (!sourceUpper) return out;
  if (allCaps) return out.toUpperCase();
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/** Copy a whole word's case shape (lower, Capitalised, ALL CAPS) onto its converted form. */
function caseLike(source: string, out: string) {
  if (isAllCaps(source)) return out.toUpperCase();
  if (isUpper(source.charAt(0))) return out.charAt(0).toUpperCase() + out.slice(1);
  return out;
}

// ---------- Latin (1995) ----------

/**
 * Official apostrophes: after o/g → ʻ (oʻ, gʻ); between other letters → ʼ (taʼlim).
 * Anything else (quotes around a word) is left as typed.
 */
export function normaliseUzbekApostrophes(word: string): string {
  const chars = [...word];
  return chars
    .map((ch, i) => {
      if (!APOSTROPHES.includes(ch)) return ch;
      const prev = chars[i - 1];
      const next = chars[i + 1];
      if (prev && /[oOgG]/.test(prev)) return OKINA;
      if (isLetter(prev) && isLetter(next)) return TUTUQ;
      return ch;
    })
    .join("");
}

/**
 * English and brand words inside Uzbek text: a "c" not in "ch", a "w", or a short all-caps
 * acronym (AI, MCP, SMM). These are left untouched in every direction.
 */
function isForeignLatin(word: string) {
  if (/c(?!h)|w/i.test(word)) return true;
  const letters = word.replace(/[^\p{L}]/gu, "");
  return letters.length >= 2 && letters.length <= 4 && letters === letters.toUpperCase() && /^[A-Z]+$/.test(letters);
}

function latnWordToCyrl(raw: string): string {
  const word = normaliseUzbekApostrophes(raw);
  const lower = word.toLowerCase();
  for (const ex of EXCEPTIONS_BY_LATN) {
    const matches = ex.prefix ? lower.startsWith(ex.latn) : lower === ex.latn;
    if (!matches) continue;
    const restSource = word.slice(ex.latn.length);
    const stem = ex.cyrl + (ex.soft && restSource === "" ? "ь" : "");
    const rest = restSource ? latnLettersToCyrl(restSource, stem, isAllCaps(word)) : "";
    return caseLike(word.slice(0, ex.latn.length) || word, stem) + rest;
  }
  return latnLettersToCyrl(word, "", isAllCaps(word));
}

/** Letter rules. `before` is Cyrillic already written in this word (decides word start and "after a vowel"). */
function latnLettersToCyrl(word: string, before: string, allCaps: boolean): string {
  const chars = [...word];
  let out = "";
  let written = before;
  const lastIsVowel = () => written.length > 0 && CYRL_VOWELS.has(written.charAt(written.length - 1).toLowerCase());
  const atStart = () => written.length === 0;
  const push = (s: string) => {
    out += s;
    written += s;
  };

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const lo = ch.toLowerCase();
    const next = chars[i + 1]?.toLowerCase();
    const next2 = chars[i + 2]?.toLowerCase();
    const up = isUpper(ch);

    if (lo === "s" && next === "h") {
      push(withCase("ш", up, allCaps));
      i += 1;
      continue;
    }
    if (lo === "c" && next === "h") {
      push(withCase("ч", up, allCaps));
      i += 1;
      continue;
    }
    if ((lo === "o" || lo === "g") && next === OKINA) {
      push(withCase(lo === "o" ? "ў" : "ғ", up, allCaps));
      i += 1;
      continue;
    }
    if (ch === TUTUQ) {
      // sʼh only separates s from h (Isʼhoq → Исҳоқ); everywhere else it is ъ.
      const prevLatin = chars[i - 1]?.toLowerCase();
      if (prevLatin === "s" && next === "h") continue;
      push(allCaps ? "Ъ" : "ъ");
      continue;
    }
    if (lo === "y" && next && "aoue".includes(next) && !(next === "o" && chars[i + 2] === OKINA)) {
      const iotated = { a: "я", o: "ё", u: "ю", e: "е" }[next]!;
      // After a consonant: kelyapti → келяпти, dunyo → дунё, but obyekt → объект.
      const prefix = next === "e" && !atStart() && !lastIsVowel() ? "ъ" : "";
      push((allCaps && prefix ? "Ъ" : prefix) + withCase(iotated, up, allCaps));
      i += 1;
      continue;
    }
    if (lo === "t" && next === "s" && (atStart() || (next2 === "i" && /^(iya|ion)/i.test(chars.slice(i + 2, i + 5).join(""))))) {
      // konstitutsiya → конституция, revolyutsion → революцион
      push(withCase("ц", up, allCaps));
      i += 1;
      continue;
    }
    if (lo === "e") {
      push(withCase(atStart() || lastIsVowel() ? "э" : "е", up, allCaps));
      continue;
    }
    const mapped = LATN_TO_CYRL[lo];
    push(mapped ? withCase(mapped, up, allCaps) : ch);
  }
  return out;
}

// ---------- Cyrillic ----------

function cyrlWordToLatn(word: string): string {
  const lower = word.toLowerCase();
  for (const ex of EXCEPTIONS_BY_CYRL) {
    const whole = ex.cyrl + (ex.soft ? "ь" : "");
    const matches = ex.prefix ? lower.startsWith(ex.cyrl) : lower === ex.cyrl || lower === whole;
    if (!matches) continue;
    let restSource = word.slice(ex.cyrl.length);
    if (ex.soft && /^ь/i.test(restSource)) restSource = restSource.slice(1);
    const stem = caseLike(word.slice(0, ex.cyrl.length), ex.latn);
    return stem + cyrlLettersToLatn(restSource, ex.cyrl, isAllCaps(word));
  }
  return cyrlLettersToLatn(word, "", isAllCaps(word));
}

function cyrlLettersToLatn(word: string, before: string, allCaps: boolean): string {
  const chars = [...word];
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const lo = ch.toLowerCase();
    const prev = (i > 0 ? chars[i - 1] : before.charAt(before.length - 1))?.toLowerCase() ?? "";
    const atStart = i === 0 && before === "";
    const next = chars[i + 1]?.toLowerCase();
    const up = isUpper(ch);

    if (lo === "е") {
      // Word start, after a vowel, or after ъ/ь: ye (ер → yer, поезд → poyezd, объект → obyekt).
      const ye = atStart || CYRL_VOWELS.has(prev) || prev === "ъ" || prev === "ь";
      out += withCase(ye ? "ye" : "e", up, allCaps);
      continue;
    }
    if (lo === "ц") {
      out += withCase(!atStart && CYRL_VOWELS.has(prev) ? "ts" : "s", up, allCaps);
      continue;
    }
    if (lo === "ъ") {
      // Before е/ё/ю/я the y of the vowel already marks it (объект → obyekt).
      if (next && "еёюя".includes(next)) continue;
      out += TUTUQ;
      continue;
    }
    if (lo === "ь") continue;
    if (lo === "с" && next === "ҳ") {
      out += withCase(`s${TUTUQ}`, up, allCaps);
      continue;
    }
    const mapped = CYRL_TO_LATN[lo];
    out += mapped ? withCase(mapped, up, allCaps) : ch;
  }
  return out;
}

// ---------- 2026 Latin ----------

function latnWordTo2026(raw: string): string {
  const word = normaliseUzbekApostrophes(raw);
  const allCaps = isAllCaps(word);
  // ş first, then drop the sʼh separator: in 2026 Latin plain "sh" means s + h (Isʼhoq → Ishoq).
  return word
    .replace(/sh/gi, (m) => withCase("ş", isUpper(m.charAt(0)), allCaps))
    .replace(/ch/gi, (m) => withCase("ç", isUpper(m.charAt(0)), allCaps))
    .replace(new RegExp(`([sS])${TUTUQ}([hH])`, "g"), "$1$2")
    .replace(new RegExp(`([gGoO])${OKINA}`, "g"), (_, l: string) =>
      ({ g: "ğ", G: "Ğ", o: "ö", O: "Ö" })[l as "g" | "G" | "o" | "O"],
    );
}

function latn2026WordToLatn(raw: string): string {
  const word = normaliseUzbekApostrophes(raw);
  const allCaps = isAllCaps(word);
  return word
    .replace(/([sS])([hH])/g, `$1${TUTUQ}$2`)
    .replace(/[şŞ]/g, (m) => withCase("sh", isUpper(m), allCaps))
    .replace(/[çÇ]/g, (m) => withCase("ch", isUpper(m), allCaps))
    .replace(/[ğĞ]/g, (m) => withCase(`g${OKINA}`, isUpper(m), allCaps))
    .replace(/[öÖ]/g, (m) => withCase(`o${OKINA}`, isUpper(m), allCaps));
}

// ---------- text ----------

const CYRL_WORD = /[\u0400-\u04FF]+/g;
// Letters with in-word apostrophes (oʻzbek, taʼlim, gʻ). A trailing apostrophe after o/g belongs to the word.
const LATN_WORD = new RegExp(
  `[A-Za-zŞşÇçĞğÖö]+(?:[${APOSTROPHE_CLASS}][A-Za-zŞşÇçĞğÖö]+|(?<=[oOgG])[${APOSTROPHE_CLASS}])*`,
  "g",
);

const LATN_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const CYRL_MONTHS = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];

/** Dates: "25-mart" in Latin, "25 март" in Cyrillic. */
function convertDates(text: string, from: "latn" | "cyrl") {
  if (from === "latn") {
    return text.replace(new RegExp(`(\\d{1,2})-(${LATN_MONTHS.join("|")})(?![\\p{L}])`, "giu"), "$1 $2");
  }
  return text.replace(new RegExp(`(\\d{1,2}) (${CYRL_MONTHS.map((m) => m.replace(/ь$/, "ь?")).join("|")})(?![\\p{L}])`, "giu"), "$1-$2");
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Parts of a post that must never change: [slots], URLs, emails, @handles, #hashtags and keep-list terms. */
function protectedPattern(keep: readonly string[]) {
  const terms = [...new Set(keep.map((t) => t.trim()).filter(Boolean))]
    .sort((a, b) => b.length - a.length)
    .map((t) => `(?<![\\p{L}\\p{N}])${escapeRegExp(t)}(?![\\p{L}\\p{N}])`);
  const parts = [
    String.raw`\[[^\]\n]*\]`,
    String.raw`(?:https?:\/\/|www\.)[^\s<>()]+`,
    String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`,
    String.raw`(?<![\p{L}\p{N}])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:uz|com|org|net|io|me|app|dev|ru|ai)(?:\/[^\s]*)?(?![\p{L}\p{N}])`,
    String.raw`@[\p{L}\p{N}_]+`,
    String.raw`#[\p{L}\p{N}_]+`,
    ...terms,
  ];
  return new RegExp(parts.join("|"), "giu");
}

function convertPlain(text: string, from: UzScript, to: UzScript): string {
  if (from === "cyrl") {
    const latn = convertDates(text, "cyrl").replace(CYRL_WORD, cyrlWordToLatn);
    return to === "latn2026" ? latn.replace(LATN_WORD, (w) => (isForeignLatin(w) ? w : latnWordTo2026(w))) : latn;
  }
  // Latin in, word by word; English and brand words stay as they are.
  const source = to === "cyrl" ? convertDates(text, "latn") : text;
  return source.replace(LATN_WORD, (w) => {
    if (isForeignLatin(w)) return w;
    const latn = from === "latn2026" ? latn2026WordToLatn(w) : normaliseUzbekApostrophes(w);
    if (to === "latn") return latn;
    if (to === "latn2026") return latnWordTo2026(latn);
    return latnWordToCyrl(latn);
  });
}

/** Which script the text is mostly in. Latin with ş/ç/ğ/ö counts as 2026 Latin. */
export function detectUzScript(text: string): UzScript {
  const cyrl = text.match(/[\u0400-\u04FF]/g)?.length ?? 0;
  const latn = text.match(/[A-Za-z]/g)?.length ?? 0;
  if (cyrl > latn) return "cyrl";
  return /[şçğöŞÇĞÖ]/.test(text) ? "latn2026" : "latn";
}

/**
 * Convert Uzbek text between scripts. Protected parts ([slots], URLs, @handles, #hashtags,
 * keep-list terms) and emoji pass through unchanged. Latin → Latin only normalises apostrophes.
 */
export function convertUzbek(text: string, { from, to, keep = [] }: ConvertOptions): string {
  const source = from ?? detectUzScript(text);
  const pattern = protectedPattern(keep);
  let out = "";
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    out += convertPlain(text.slice(last, match.index), source, to) + match[0];
    last = match.index + match[0].length;
  }
  return out + convertPlain(text.slice(last), source, to);
}
