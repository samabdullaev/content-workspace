// Unit tests for the post markup parser. Run: npm run test:format
// Node strips the TypeScript types itself, so the parser is tested exactly as the app ships it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatIssues, toPlain, toTelegram } from "../src/lib/telegram-format.ts";

/** The substring an entity covers, the way Telegram cuts it (UTF-16 units = JS string indices). */
const covered = (text, e) => text.slice(e.offset, e.offset + e.length);

test("plain text passes through with no entities", () => {
  assert.deepEqual(toTelegram("Salom, dunyo!"), { text: "Salom, dunyo!", entities: [] });
});

test("bold, italic, strike, spoiler", () => {
  const { text, entities } = toTelegram("**Bold** and *it* and ~~gone~~ and ||secret||");
  assert.equal(text, "Bold and it and gone and secret");
  assert.deepEqual(
    entities.map((e) => [e.type, covered(text, e)]),
    [
      ["bold", "Bold"],
      ["italic", "it"],
      ["strikethrough", "gone"],
      ["spoiler", "secret"],
    ],
  );
});

test("links become text_link entities", () => {
  const { text, entities } = toTelegram("Join [the meetup](https://uztech.uz/events) today");
  assert.equal(text, "Join the meetup today");
  assert.equal(entities.length, 1);
  assert.equal(entities[0].type, "text_link");
  assert.equal(entities[0].url, "https://uztech.uz/events");
  assert.equal(covered(text, entities[0]), "the meetup");
});

test("Uzbek ʻ and emoji are measured in UTF-16 units", () => {
  // 🚀 is a surrogate pair (2 units); ʻ (U+02BB) is one unit.
  const body = "🚀 **Oʻzbekiston** startaplari 👨‍💻 uchun ||sirli|| [roʻyxat](https://t.me/uztech)";
  const { text, entities } = toTelegram(body);
  assert.equal(text, "🚀 Oʻzbekiston startaplari 👨‍💻 uchun sirli roʻyxat");
  const bold = entities.find((e) => e.type === "bold");
  assert.equal(bold.offset, 3); // "🚀" (2) + space (1)
  assert.equal(bold.length, "Oʻzbekiston".length);
  assert.equal(covered(text, bold), "Oʻzbekiston");
  assert.equal(covered(text, entities.find((e) => e.type === "spoiler")), "sirli");
  assert.equal(covered(text, entities.find((e) => e.type === "text_link")), "roʻyxat");
});

test("quote lines become one blockquote; >> is expandable", () => {
  const { text, entities } = toTelegram("Intro\n> line one\n> **line** two\nAfter\n>> long digest");
  assert.equal(text, "Intro\nline one\nline two\nAfter\nlong digest");
  const quote = entities.find((e) => e.type === "blockquote");
  assert.equal(covered(text, quote), "line one\nline two");
  assert.equal(covered(text, entities.find((e) => e.type === "bold")), "line");
  assert.equal(covered(text, entities.find((e) => e.type === "expandable_blockquote")), "long digest");
});

test("nested marks are fully contained, outer first", () => {
  const { text, entities } = toTelegram("***both*** and **a *b* c**");
  assert.equal(text, "both and a b c");
  for (const inner of entities) {
    for (const outer of entities) {
      const overlap = inner.offset < outer.offset + outer.length && outer.offset < inner.offset + inner.length;
      const contained =
        (inner.offset >= outer.offset && inner.offset + inner.length <= outer.offset + outer.length) ||
        (outer.offset >= inner.offset && outer.offset + outer.length <= inner.offset + inner.length);
      assert.ok(!overlap || contained, "entities may nest but never cross");
    }
  }
  assert.deepEqual(entities.slice(0, 2).map((e) => e.type).sort(), ["bold", "italic"]);
});

test("handles and lone symbols stay literal: @marketing_bolimi, 5 * 3, [slot]", () => {
  const body = "Yozing: @marketing_bolimi. 5 * 3 = 15. Sana: [date]. Narx*";
  assert.deepEqual(toTelegram(body), { text: body, entities: [] });
  assert.deepEqual(formatIssues(body), []);
});

test("unclosed marks stay literal and are reported", () => {
  const { text, entities } = toTelegram("**Oops this never closes");
  assert.equal(text, "**Oops this never closes");
  assert.deepEqual(entities, []);
  const issues = formatIssues("**Oops this never closes");
  assert.equal(issues.length, 1);
  assert.match(issues[0], /bold/);
});

test("escapes keep markers as text", () => {
  assert.deepEqual(toTelegram("\\*not italic\\*"), { text: "*not italic*", entities: [] });
  assert.deepEqual(formatIssues("\\*not italic"), []);
});

test("bad links are reported and never sent as links", () => {
  const body = "Click [here](javascript:alert(1)) or [there](ftp://x.uz) or [ok](https://x.uz)";
  const issues = formatIssues(body);
  assert.ok(issues.some((i) => i.includes("ftp://x.uz")));
  const { entities } = toTelegram(body);
  assert.deepEqual(
    entities.filter((e) => e.type === "text_link").map((e) => e.url),
    ["https://x.uz"],
  );
});

test("leading/trailing whitespace is trimmed and offsets shift with it", () => {
  const { text, entities } = toTelegram("\n\n  **Hi** there  \n");
  assert.equal(text, "Hi there");
  assert.equal(covered(text, entities[0]), "Hi");
});

test("plain text for other platforms keeps link targets on request", () => {
  const body = "**Hook** line\nRead [the post](https://x.uz/p)";
  assert.equal(toPlain(body), "Hook line\nRead the post");
  assert.equal(toPlain(body, { withLinks: true }), "Hook line\nRead the post (https://x.uz/p)");
});

test("length is counted after markup, the way Telegram's 4096 limit is", () => {
  const body = `**${"a".repeat(4096)}**`;
  assert.equal(toPlain(body).length, 4096);
});
