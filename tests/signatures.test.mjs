// Pure rules behind starred signatures. Run: npx -y tsx --test tests/signatures.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { appendSignature, signatureFor } from "../src/lib/signatures.ts";

const brand = { id: "s1", channel_id: null };
const tg = { id: "s2", channel_id: "tg" };

test("a channel's own signature wins over the brand-wide one", () => {
  assert.equal(signatureFor([brand, tg], "tg"), tg);
  assert.equal(signatureFor([brand, tg], "li"), brand);
  assert.equal(signatureFor([brand, tg], null), brand);
  assert.equal(signatureFor([tg], "li"), null);
  assert.equal(signatureFor([], "tg"), null);
});

test("appends after a blank line, word for word, never twice", () => {
  assert.equal(appendSignature("Hello", "— UzTech"), "Hello\n\n— UzTech");
  assert.equal(appendSignature("Hello\n\n", "— UzTech\n"), "Hello\n\n— UzTech");
  assert.equal(appendSignature("Hello\n\n— UzTech", "— UzTech"), "Hello\n\n— UzTech");
  assert.equal(appendSignature("", "— UzTech"), "");
  assert.equal(appendSignature("Hello", null), "Hello");
});
