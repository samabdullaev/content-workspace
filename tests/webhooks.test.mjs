// SSRF guard and signing for outbound webhooks (src/lib/webhooks/ssrf.ts).
// Run: npm run test:webhooks
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { checkWebhookUrl, isBlockedAddress, sendWebhook, signatureHeader, webhookUrlProblem } from "../src/lib/webhooks/ssrf.ts";

test("private, loopback, link-local, CGNAT and metadata addresses are blocked", () => {
  for (const ip of [
    "0.0.0.0", "127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "100.64.0.1",
    "169.254.169.254", "224.0.0.1", "255.255.255.255",
    "::", "::1", "fc00::1", "fd12:3456::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:169.254.169.254", "64:ff9b::a00:1", "2002:a00:1::1", "ff02::1",
  ]) {
    assert.equal(isBlockedAddress(ip), true, ip);
  }
});

test("public addresses are allowed", () => {
  for (const ip of ["93.184.215.14", "8.8.8.8", "172.32.0.1", "100.128.0.1", "2606:2800:21f:cb07:6820:80da:af6b:8b2c"]) {
    assert.equal(isBlockedAddress(ip), false, ip);
  }
});

test("URL policy: https, port 443, no credentials, no local names or private literals", () => {
  assert.match(webhookUrlProblem("http://example.com/x"), /https/);
  assert.match(webhookUrlProblem("https://example.com:8443/x"), /443/);
  assert.match(webhookUrlProblem("https://user:pw@example.com/x"), /password/);
  assert.match(webhookUrlProblem("https://localhost/x"), /public/);
  assert.match(webhookUrlProblem("https://printer.local/x"), /public/);
  assert.match(webhookUrlProblem("https://169.254.169.254/latest/meta-data"), /public/);
  assert.match(webhookUrlProblem("https://[::1]/x"), /public/);
  assert.match(webhookUrlProblem("https://0x7f.0.0.1/x"), /public/); // WHATWG URL normalises to 127.0.0.1
  assert.match(webhookUrlProblem("not a url"), /valid/);
  assert.equal(webhookUrlProblem("https://example.com:443/hooks?x=1"), null);
});

test("DNS names that resolve to private addresses are refused", async () => {
  assert.match(await checkWebhookUrl("https://localtest.me/x"), /public/); // resolves to 127.0.0.1
  assert.match(await checkWebhookUrl("https://no-such-host.invalid/x"), /find/);
});

test("sending refuses a private target without connecting", async () => {
  const result = await sendWebhook({ url: "https://127.0.0.1/x", secret: "s", event: "ping", body: "{}" });
  assert.equal(result.ok, false);
  assert.match(result.error, /public/);
});

test("signature is t=<seconds>,v1=hex(hmac_sha256(secret, t.body))", () => {
  const body = JSON.stringify({ id: "x", type: "ping" });
  const header = signatureHeader("whsec_test", body, 1766200000);
  const expected = createHmac("sha256", "whsec_test").update(`1766200000.${body}`).digest("hex");
  assert.equal(header, `t=1766200000,v1=${expected}`);
});
