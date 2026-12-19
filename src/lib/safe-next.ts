// Only app pages under /projects, or an invite link (/join/ + a 43-char base64url token, nothing after).
// The returned value itself is checked, after URL normalisation, so inputs like "/.//evil.com"
// (which normalise to "//evil.com") fall back.
const SAFE_NEXT = /^(?:\/projects(\/[A-Za-z0-9._~\-/]*)?|\/join\/[A-Za-z0-9_-]{43})$/;

export const DEFAULT_NEXT = "/projects";

export function safeNext(value: unknown): string {
  const fallback = DEFAULT_NEXT;
  if (typeof value !== "string") return fallback;
  const base = "http://postbrain.local";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return fallback;
  }
  if (url.origin !== base || url.pathname.includes("//")) return fallback;
  return SAFE_NEXT.test(url.pathname) ? url.pathname + url.search : fallback;
}
