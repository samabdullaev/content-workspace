import { createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { BlockList, isIP } from "node:net";

// Outbound webhook HTTP, guarded against SSRF. Pure Node (no server-only) so tests/webhooks.test.mjs can
// import it. Rules: https only, port 443 only, no credentials in the URL, the host must resolve only to
// public addresses, the connection is pinned to the address that was checked (no DNS rebinding between
// check and send), redirects are never followed, 5 s timeout, the response body is discarded.

export const WEBHOOK_TIMEOUT_MS = 5000;
const MAX_URL_LENGTH = 2000;

// Separate lists per family: Node matches IPv4 addresses against IPv4-mapped IPv6 rules too.
const blockedV4 = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], // "this network", incl. 0.0.0.0
  ["10.0.0.0", 8],
  ["100.64.0.0", 10], // CGNAT
  ["127.0.0.0", 8],
  ["169.254.0.0", 16], // link-local, incl. cloud metadata 169.254.169.254
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved, incl. 255.255.255.255
] as const) {
  blockedV4.addSubnet(net, prefix, "ipv4");
}
// IPv6: only global unicast (2000::/3) is allowed. That alone excludes ::, ::1, IPv4-mapped ::ffff:0:0/96,
// NAT64 64:ff9b::/96, discard 100::/64, unique local fc00::/7, link-local fe80::/10 and multicast ff00::/8.
// Inside 2000::/3, these special ranges are blocked too:
const globalUnicastV6 = new BlockList();
globalUnicastV6.addSubnet("2000::", 3, "ipv6");
const blockedV6 = new BlockList();
for (const [net, prefix] of [
  ["2001::", 23], // IETF protocol assignments, incl. Teredo 2001::/32 and benchmarking
  ["2001:db8::", 32], // documentation
  ["2002::", 16], // 6to4 (embeds an IPv4 address)
] as const) {
  blockedV6.addSubnet(net, prefix, "ipv6");
}

/** True for loopback, private, link-local, CGNAT, metadata, multicast, reserved and documentation addresses. */
export function isBlockedAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return blockedV4.check(address, "ipv4");
  if (family === 6) return !globalUnicastV6.check(address, "ipv6") || blockedV6.check(address, "ipv6");
  return true;
}

/** Syntax and policy checks that need no network. Returns a message fit to show, or null. */
export function webhookUrlProblem(raw: string): string | null {
  const text = raw.trim();
  if (!text) return "Paste the URL that should receive events.";
  if (text.length > MAX_URL_LENGTH) return "That URL is too long.";
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return "That isn't a valid URL.";
  }
  if (url.protocol !== "https:") return "Use an https:// URL.";
  if (url.port && url.port !== "443") return "Use the standard https port (443).";
  if (url.username || url.password) return "Remove the user name or password from the URL.";
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host || host === "localhost" || /\.(localhost|local|internal|lan|home\.arpa)$/.test(host)) {
    return "The URL must point to a public server.";
  }
  if (isIP(host) && isBlockedAddress(host)) return "The URL must point to a public server.";
  return null;
}

export class WebhookUrlError extends Error {}

/** Resolves the host and returns one address to connect to; throws if ANY address is not public. */
export async function resolvePublicAddress(hostname: string): Promise<{ address: string; family: 4 | 6 }> {
  const host = hostname.replace(/^\[|\]$/g, "");
  const literal = isIP(host);
  if (literal) {
    if (isBlockedAddress(host)) throw new WebhookUrlError("The URL must point to a public server.");
    return { address: host, family: literal as 4 | 6 };
  }
  let addresses: { address: string; family: number }[];
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new WebhookUrlError("We couldn't find that server. Check the URL.");
  }
  if (addresses.length === 0) throw new WebhookUrlError("We couldn't find that server. Check the URL.");
  // Every answer must be public: a mixed answer is how rebinding tricks start.
  if (addresses.some((a) => isBlockedAddress(a.address))) {
    throw new WebhookUrlError("The URL must point to a public server.");
  }
  const first = addresses[0];
  return { address: first.address, family: first.family === 6 ? 6 : 4 };
}

/** Full check before saving or sending: policy, then DNS. Returns a message, or null when the URL is fine. */
export async function checkWebhookUrl(raw: string): Promise<string | null> {
  const problem = webhookUrlProblem(raw);
  if (problem) return problem;
  try {
    await resolvePublicAddress(new URL(raw.trim()).hostname);
    return null;
  } catch (err) {
    if (err instanceof WebhookUrlError) return err.message;
    throw err;
  }
}

/** Signature header value: t=<unix seconds>,v1=<hex HMAC-SHA256 of "t.body"> (docs/api.md). */
export function signatureHeader(secret: string, body: string, timestamp = Math.floor(Date.now() / 1000)) {
  const v1 = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return `t=${timestamp},v1=${v1}`;
}

export type SendResult = { ok: true; status: number } | { ok: false; status: number | null; error: string };

/**
 * POSTs a signed JSON body to a checked webhook URL. The URL and DNS are checked again here, and the
 * socket connects to the checked address (TLS still verifies the hostname). 2xx = delivered; redirects
 * count as failures and are not followed.
 */
export async function sendWebhook({
  url: rawUrl,
  secret,
  event,
  body,
}: {
  url: string;
  secret: string;
  event: string;
  body: string;
}): Promise<SendResult> {
  const problem = webhookUrlProblem(rawUrl);
  if (problem) return { ok: false, status: null, error: problem };
  const url = new URL(rawUrl.trim());
  let target: { address: string; family: 4 | 6 };
  try {
    target = await resolvePublicAddress(url.hostname);
  } catch (err) {
    if (err instanceof WebhookUrlError) return { ok: false, status: null, error: err.message };
    throw err;
  }

  return new Promise<SendResult>((resolve) => {
    let settled = false;
    const finish = (result: SendResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const req = request(
      {
        protocol: "https:",
        hostname: url.hostname.replace(/^\[|\]$/g, ""),
        port: 443,
        path: `${url.pathname}${url.search}`,
        method: "POST",
        servername: isIP(url.hostname) ? undefined : url.hostname,
        // Pin the connection to the address that passed the check.
        lookup: (_host, options, callback) => {
          if (typeof options === "object" && options && "all" in options && options.all) {
            (callback as unknown as (err: null, addresses: { address: string; family: number }[]) => void)(null, [target]);
          } else {
            callback(null, target.address, target.family);
          }
        },
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          "User-Agent": "Postbrain-Webhooks/1.0",
          "X-Postbrain-Event": event,
          "X-Postbrain-Signature": signatureHeader(secret, body),
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        // The body is never read: drop it and close the socket.
        res.destroy();
        if (status >= 200 && status < 300) finish({ ok: true, status });
        else if (status >= 300 && status < 400) finish({ ok: false, status, error: `Redirects aren't followed (HTTP ${status}).` });
        else finish({ ok: false, status, error: `The server answered HTTP ${status}.` });
      },
    );
    const timer = setTimeout(() => {
      req.destroy();
      finish({ ok: false, status: null, error: `No answer within ${WEBHOOK_TIMEOUT_MS / 1000} seconds.` });
    }, WEBHOOK_TIMEOUT_MS);
    req.on("error", (err) => finish({ ok: false, status: null, error: `Couldn't connect: ${err.message}`.slice(0, 300) }));
    req.end(body);
  });
}
