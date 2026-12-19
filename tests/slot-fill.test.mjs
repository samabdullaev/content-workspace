// Filling a [slot] is a fact, not a style edit: learning from an edit compares against the slot-filled draft.
// Run: npm run test:slots
import assert from "node:assert/strict";
import { test } from "node:test";
import { fillSlotsFrom } from "../src/lib/ai/style.ts";

test("only filled slots: the filled draft equals the founder's version", () => {
  const draft = "Suratlarda:\n— qovurilgan sana: [qovurilgan sana]\n— yetkazish kuni: [yetkazish kuni]\n\nSinov uchun yozing.";
  const edited = "Suratlarda:\n— qovurilgan sana: 15-dekabr\n— yetkazish kuni: 18-dekabr\n\nSinov uchun yozing.";
  assert.equal(fillSlotsFrom(draft, edited), edited);
});

test("a slot at the very end is filled up to the end of its line", () => {
  assert.equal(fillSlotsFrom("Download the app: [app link]", "Download the app: https://example.com"), "Download the app: https://example.com");
});

test("other edits stay visible: only the slot is filled", () => {
  const draft = "Hello, and welcome to Clubs.\n\nWe list [number] clubs.\n\nGlad you're here 🙂";
  const edited = "Clubs is live.\n\nWe list 40 clubs.";
  // The greeting change and the cut ending are still differences the AI can learn from; the slot is not.
  assert.equal(fillSlotsFrom(draft, edited), "Hello, and welcome to Clubs.\n\nWe list 40 clubs.\n\nGlad you're here 🙂");
});

test("a slot whose line was rewritten stays as it was", () => {
  const draft = "Date: [date]\nPlace: [place]";
  const edited = "Come on Friday at the Hub.";
  assert.equal(fillSlotsFrom(draft, edited), draft);
});

test("no slots: the draft comes back unchanged", () => {
  assert.equal(fillSlotsFrom("Plain draft.", "Edited draft."), "Plain draft.");
});

test("Check with brain fixes the founder applied are part of the baseline, not edits to learn from", async () => {
  // Regression: applying "Check it in ten minutes:" → "Check these three things:" came back as a new style rule.
  const { applyFixes } = await import("../src/lib/ai/style.ts");
  const draft = "Check it in ten minutes:\n- Domain\n- Hosting";
  const fixes = [{ from: "Check it in ten minutes:", to: "Check these three things:" }];
  const kept = "Check these three things:\n- Domain\n- Hosting";
  assert.equal(applyFixes(draft, fixes), kept);
  // The founder's own change on top still shows up as a difference.
  assert.notEqual(applyFixes(draft, fixes), "Check these three things:\n- Domain");
  // A fix whose text is gone is skipped.
  assert.equal(applyFixes("Other text", fixes), "Other text");
});

test("a fix is inserted literally, even with $ patterns in it", async () => {
  const { applyFixes } = await import("../src/lib/ai/style.ts");
  assert.equal(applyFixes("Price: X", [{ from: "X", to: "$& and $1" }]), "Price: $& and $1");
});
