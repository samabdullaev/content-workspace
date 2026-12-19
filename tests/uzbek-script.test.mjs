// Uzbek script converter: Latin (1995) ⇄ Cyrillic ⇄ 2026 Latin, with real sentences both ways.
// Run: node --test --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/uzbek-script.test.mjs
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { convertUzbek, detectUzScript, normaliseUzbekApostrophes } from "../src/lib/uzbek-script.ts";

const toCyrl = (t, keep) => convertUzbek(t, { from: "latn", to: "cyrl", keep });
const toLatn = (t, keep) => convertUzbek(t, { from: "cyrl", to: "latn", keep });
const to2026 = (t, from = "latn") => convertUzbek(t, { from, to: "latn2026" });
const from2026 = (t, to = "latn") => convertUzbek(t, { from: "latn2026", to });

// [Latin 1995, Cyrillic] pairs that must convert exactly both ways.
const PAIRS = [
  ["Oʻzbekiston Respublikasi poytaxti Toshkent shahri.", "Ўзбекистон Республикаси пойтахти Тошкент шаҳри."],
  ["Ertaga ertalab yetti yarimda uchrashamiz.", "Эртага эрталаб етти яримда учрашамиз."],
  ["Bugun ishlayapti, ertaga ham kelyapti.", "Бугун ишлаяпти, эртага ҳам келяпти."],
  ["Dunyo boʻylab gʻoya qayerda tugʻiladi?", "Дунё бўйлаб ғоя қаерда туғилади?"],
  ["Maʼlumot, taʼlim va sanʼat haqida aʼlo maqola.", "Маълумот, таълим ва санъат ҳақида аъло мақола."],
  ["Isʼhoq akaning yoʻli uzoq.", "Исҳоқ аканинг йўли узоқ."],
  ["Yangi ekran, eshik va shoir.", "Янги экран, эшик ва шоир."],
  ["Oyoq kiyim doʻkoni poyezd bekati yonida.", "Оёқ кийим дўкони поезд бекати ёнида."],
  ["Konstitutsiya kuni litseyda konsert boʻladi.", "Конституция куни лицейда концерт бўлади."],
  ["Kompyuter va obyekt.", "Компьютер ва объект."],
  ["Chiroyli choʻntak, mashgʻulot, qoʻshiq.", "Чиройли чўнтак, машғулот, қўшиқ."],
  ["Sentabr va dekabr oylarida.", "Сентябрь ва декабрь ойларида."],
  ["TOSHKENT SHAHRI", "ТОШКЕНТ ШАҲРИ"],
  ["Shahar markazida Chorsu bozori.", "Шаҳар марказида Чорсу бозори."],
];

describe("Latin → Cyrillic", () => {
  for (const [latn, cyrl] of PAIRS) test(latn, () => assert.equal(toCyrl(latn), cyrl));

  test("accepts every apostrophe variant for oʻ, gʻ and the tutuq", () => {
    for (const a of ["'", "‘", "’", "`", "ʻ", "ʼ"]) {
      assert.equal(toCyrl(`O${a}zbek tili g${a}alaba ta${a}lim`), "Ўзбек тили ғалаба таълим");
    }
  });

  test("dates: 25-mart becomes 25 март", () => {
    assert.equal(toCyrl("Uchrashuv 25-mart kuni."), "Учрашув 25 март куни.");
  });

  test("e is э at a word start and after a vowel, е after a consonant", () => {
    assert.equal(toCyrl("ekran telefon shoir duet"), "экран телефон шоир дуэт");
  });

  test("ts is ц only in -tsiya / -tsion and at a word start; ketsa stays кетса", () => {
    assert.equal(toCyrl("ketsa aytsa revolyutsiya"), "кетса айтса революция");
  });

  test("yoʻl is йўл, not ёʻл", () => {
    assert.equal(toCyrl("yoʻq yoʻl"), "йўқ йўл");
  });
});

describe("Cyrillic → Latin", () => {
  for (const [latn, cyrl] of PAIRS) test(cyrl, () => assert.equal(toLatn(cyrl), latn));

  test("writes the official ʻ (U+02BB) and ʼ (U+02BC)", () => {
    const out = toLatn("ўғил маъно");
    assert.equal(out, "o\u02BBg\u02BBil ma\u02BCno");
  });

  test("ц is s at a word start and after a consonant, ts after a vowel", () => {
    assert.equal(toLatn("цирк акция лицей"), "sirk aksiya litsey");
  });

  test("dates: 25 март becomes 25-mart", () => {
    assert.equal(toLatn("1 сентябрь куни"), "1-sentabr kuni");
  });

  test("Sh in a capitalised word, SH in all caps", () => {
    assert.equal(toLatn("Шаҳар ШАҲАР Чорсу ЧОРСУ"), "Shahar SHAHAR Chorsu CHORSU");
  });
});

describe("2026 Latin", () => {
  test("Latin → 2026: sh→ş, ch→ç, gʻ→ğ, oʻ→ö", () => {
    assert.equal(to2026("Oʻzbekiston, Toshkent, choy, gʻalaba, qoʻshiq"), "Özbekiston, Toşkent, çoy, ğalaba, qöşiq");
  });

  test("Latin → 2026: sʼh loses its separator (Isʼhoq → Ishoq), other tutuqs stay", () => {
    assert.equal(to2026("Isʼhoq taʼlim oldi"), "Ishoq taʼlim oldi");
  });

  test("2026 → Latin reads plain sh as s + h", () => {
    assert.equal(from2026("Ishoq Toşkentga keldi"), "Isʼhoq Toshkentga keldi");
  });

  test("2026 → Cyrillic and Cyrillic → 2026", () => {
    assert.equal(from2026("Çoy içdik, Ishoq", "cyrl"), "Чой ичдик, Исҳоқ");
    assert.equal(to2026("Тошкент шаҳрида ўқиймиз", "cyrl"), "Toşkent şahrida öqiymiz");
  });

  test("all caps", () => {
    assert.equal(to2026("TOSHKENT SHAHRI"), "TOŞKENT ŞAHRI");
    assert.equal(from2026("TOŞKENT ŞAHRI"), "TOSHKENT SHAHRI");
  });

  test("round trip Latin → 2026 → Latin", () => {
    for (const [latn] of PAIRS) assert.equal(from2026(to2026(latn)), latn);
  });
});

describe("protected parts", () => {
  const post =
    "Roʻyxatdan oʻting: https://uztech.uz/meetup va t.me/uztech_uz 🚀 @uztech #UzTech [vaqt] da. Savollar: hello@uztech.uz";

  test("URLs, emails, @handles, #hashtags, [slots] and emoji survive Latin → Cyrillic", () => {
    assert.equal(
      toCyrl(post),
      "Рўйхатдан ўтинг: https://uztech.uz/meetup ва t.me/uztech_uz 🚀 @uztech #UzTech [vaqt] да. Саволлар: hello@uztech.uz",
    );
  });

  test("and survive the way back", () => {
    assert.equal(toLatn(toCyrl(post)), post);
  });

  test("glossary keep-list terms stay as written, any case", () => {
    assert.equal(
      toCyrl("Postbrain va Sherzod Akademiyasi haqida", ["Postbrain", "sherzod akademiyasi"]),
      "Postbrain ва Sherzod Akademiyasi ҳақида",
    );
  });

  test("English words with c or w and short acronyms are left alone", () => {
    assert.equal(toCyrl("Claude Code va MCP bilan AI workshop"), "Claude Code ва MCP билан AI workshop");
  });

  test("Latin words inside Cyrillic text stay Latin", () => {
    assert.equal(toLatn("Telegram каналимиз"), "Telegram kanalimiz");
  });
});

describe("helpers", () => {
  test("detectUzScript", () => {
    assert.equal(detectUzScript("Ўзбекистон Республикаси"), "cyrl");
    assert.equal(detectUzScript("Oʻzbekiston Respublikasi"), "latn");
    assert.equal(detectUzScript("Özbekiston Respublikasi, Toşkent"), "latn2026");
  });

  test("Latin → Latin only normalises apostrophes", () => {
    assert.equal(convertUzbek("O'zbek g`alaba ta'lim", { from: "latn", to: "latn" }), "Oʻzbek gʻalaba taʼlim");
  });

  test("normaliseUzbekApostrophes leaves quotes around words alone", () => {
    assert.equal(normaliseUzbekApostrophes("'salom'"), "'salom'");
  });

  test("empty text", () => {
    assert.equal(toCyrl(""), "");
  });
});
