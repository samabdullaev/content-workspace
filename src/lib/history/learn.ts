import "server-only";
import { z } from "zod";
import { generate } from "@/lib/ai/client";
import { workingLanguage } from "@/lib/ai/language";
import { LANGUAGE_LABELS } from "@/lib/constants";
import { BRAND_UTC_OFFSET_HOURS } from "@/lib/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import type { StoredInsights } from "./insights";
import { SETTLE_DAYS, historyForPrompt, type HistoryStats } from "./stats";

// Learn from history: code has already computed the numbers per account; one Claude call turns them
// plus the best and most typical real posts into a style profile, findings, rule proposals and
// snippet picks. Voice samples and snippets are always copied verbatim from real posts by code:
// the model only chooses which ones (by reference), so it can't put words in the brand's mouth.

const MAX_VOICE_SAMPLES = 12;
const MAX_NEW_SAMPLES = 4;
const MAX_RULES = 5;
const PROMPT_POST_CHARS = 1200;

const learnSchema = z.object({
  findings: z
    .array(z.object({ headline: z.string().describe("Plain-language finding, under 90 characters."), detail: z.string().describe("One or two sentences with the exact numbers from the data.") }))
    .describe("3 to 5 findings a founder can act on, most useful first."),
  tone: z.string().describe("How this brand actually writes, in one or two sentences."),
  what_works: z.array(z.string()).describe("Up to 4 things that get more views or reactions here, each tied to a number from the data."),
  formats: z.array(z.string()).describe("Up to 4 recurring post types or series, e.g. 'Event announcement with date, place and registration link'."),
  signature_phrases: z.array(z.string()).describe("Up to 5 phrases the brand repeats, copied word for word from the posts."),
  voice_samples: z.array(z.string()).describe("References (P1, P2…) of up to 4 posts that best show the voice. Prefer well-performing, typical posts over one-offs."),
  snippets: z
    .array(z.object({ ref: z.string().describe("S1, S2… from <recurring_lines>"), name: z.string().describe("Short Library name, e.g. 'Event footer'"), why: z.string() }))
    .describe("Recurring headers/footers worth saving as reusable snippets. Only refs from <recurring_lines>; skip ones that change every time."),
  rules: z
    .array(z.object({ kind: z.enum(["never", "always", "style"]), text: z.string().describe("Under 150 characters."), evidence: z.string().describe("The numbers or posts behind it.") }))
    .describe("Up to 5 writing rules the history supports. Not already in <existing_rules>."),
});

type Candidate = { ref: string; text: string; views: number | null; postedAt: string | null; platform: string };
type SnippetCandidate = { ref: string; text: string; kind: "header" | "footer"; count: number; channelId: string | null };

export type AccountStats = { platform: string; account: string; channelId: string | null; stats: HistoryStats | null; note: string | null };

const normaliseRule = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const clip = (s: string, n: number) => ([...s].length > n ? `${[...s].slice(0, n).join("")}…` : s);

/** Latest finished import per account (re-importing one channel keeps the others' numbers). */
async function latestImports(projectId: string): Promise<AccountStats[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("history_imports")
    .select("platform, account, channel_id, stats, message, finished_at")
    .eq("project_id", projectId)
    .eq("status", "done")
    .in("platform", ["telegram", "youtube"])
    .order("finished_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  const seen = new Set<string>();
  const out: AccountStats[] = [];
  for (const row of data) {
    const key = `${row.platform}:${row.account.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ platform: row.platform, account: row.account, channelId: row.channel_id, stats: (row.stats as unknown as HistoryStats) ?? null, note: row.message });
  }
  return out;
}

async function candidatePosts(projectId: string, accounts: AccountStats[]) {
  const admin = createAdminClient();
  const settledBefore = new Date(Date.now() - SETTLE_DAYS * 86_400_000).toISOString();
  const candidates: Candidate[] = [];
  const add = (rows: { text: string; views: number | null; posted_at: string | null; platform: string }[]) => {
    for (const r of rows) {
      if (candidates.some((c) => c.text === r.text)) continue;
      candidates.push({ ref: `P${candidates.length + 1}`, text: r.text, views: r.views, postedAt: r.posted_at, platform: r.platform });
    }
  };
  for (const a of accounts) {
    if (!a.channelId) continue;
    const base = () =>
      admin.from("imported_posts").select("text, views, posted_at, platform").eq("project_id", projectId).eq("channel_id", a.channelId!).eq("source", "import");
    const [topRes, recentRes] = await Promise.all([
      base().not("views", "is", null).lte("posted_at", settledBefore).order("views", { ascending: false }).limit(12),
      base().order("posted_at", { ascending: false }).limit(8),
    ]);
    if (topRes.error) throw new Error(topRes.error.message);
    if (recentRes.error) throw new Error(recentRes.error.message);
    add(topRes.data.filter((r) => r.text.length >= 80).slice(0, 5));
    add(recentRes.data.filter((r) => r.text.length >= 80).slice(0, 3));
  }
  const pasted = await admin.from("imported_posts").select("text, views, posted_at, platform").eq("project_id", projectId).eq("source", "paste").order("imported_at", { ascending: false }).limit(15);
  if (pasted.error) throw new Error(pasted.error.message);
  add(pasted.data);
  const site = await admin.from("imported_posts").select("url, text").eq("project_id", projectId).eq("source", "web_summary").order("imported_at", { ascending: false }).limit(1);
  if (site.error) throw new Error(site.error.message);
  return { candidates, pastedCount: pasted.data.length, website: site.data[0] ? { url: site.data[0].url ?? "", text: site.data[0].text } : null };
}

function snippetCandidates(accounts: AccountStats[]): SnippetCandidate[] {
  const out: SnippetCandidate[] = [];
  for (const a of accounts) {
    if (!a.stats) continue;
    for (const [kind, list] of [["header", a.stats.extra.openings], ["footer", a.stats.extra.closings]] as const) {
      for (const p of list) out.push({ ref: `S${out.length + 1}`, text: p.text, kind, count: p.count, channelId: a.channelId });
    }
  }
  return out;
}

export type LearnResult = { insights: StoredInsights; newSamples: string[]; rules: { kind: "never" | "always" | "style"; text: string; evidence: string }[] };

/** Gathers what was imported and runs the one learning call. Writes nothing (the caller re-checks access first). */
export async function learnFromHistory(projectId: string, userId: string): Promise<LearnResult | null> {
  const admin = createAdminClient();
  const [project, profile, rules, accounts] = await Promise.all([
    admin.from("projects").select("name").eq("id", projectId).single(),
    admin.from("brand_profiles").select("character, languages, voice_samples").eq("project_id", projectId).single(),
    admin.from("brand_rules").select("kind, text, status").eq("project_id", projectId),
    latestImports(projectId),
  ]);
  if (project.error) throw new Error(project.error.message);
  if (profile.error) throw new Error(profile.error.message);
  if (rules.error) throw new Error(rules.error.message);

  const { candidates, pastedCount, website } = await candidatePosts(projectId, accounts);
  const snippets = snippetCandidates(accounts);
  const withStats = accounts.filter((a) => a.stats && a.stats.base.postsRead > 0);
  if (withStats.length === 0 && candidates.length === 0 && !website) return null;

  const prompt = `<brand>
Name: ${project.data.name}
Tone so far: ${profile.data.character ?? "(not set)"}
Languages: ${profile.data.languages.map((l) => LANGUAGE_LABELS[l]).join(", ")}
Working language: ${workingLanguage(profile.data.languages)}
</brand>

<account_numbers>
${withStats.map((a) => historyForPrompt(a.stats!, BRAND_UTC_OFFSET_HOURS) + (a.note ? `\nNote: ${a.note}` : "")).join("\n\n") || "(no account numbers: only pasted posts or a website)"}
</account_numbers>

<posts>
${candidates.map((c) => `[${c.ref}] ${c.platform}${c.postedAt ? `, ${c.postedAt.slice(0, 10)}` : ""}${c.views !== null ? `, ${c.views} views` : ""}\n"""${clip(c.text, PROMPT_POST_CHARS)}"""`).join("\n\n") || "(none)"}
</posts>

<recurring_lines>
${snippets.map((s) => `[${s.ref}] ${s.kind}, in ${s.count} posts:\n"""${s.text}"""`).join("\n\n") || "(none found)"}
</recurring_lines>

<website>
${website ? `${website.url}\n${website.text}` : "(none)"}
</website>

<existing_rules>
${rules.data.map((r) => `- [${r.kind}, ${r.status}] ${r.text}`).join("\n") || "(none)"}
</existing_rules>

Learn how this brand posts and what works for it.`;

  const out = await generate({
    action: "history_learn",
    userId,
    projectId,
    system: `You study a brand's own past posts so an AI writing assistant can continue in the same voice and repeat what works.
Every number you mention must come from <account_numbers> or a post's view count; never compute or invent numbers, and say "about" because public counters are approximate. Newer posts have had less time to collect views.
Write findings, rules and evidence notes in plain, friendly words in the brand's working language (from <brand>) that a founder understands in one read: what they do, what works, what to do more of. No jargon, no hype.
Signature phrases must be copied word for word from the posts. Pick voice samples and snippets only by their references.
Hours and weekdays are in the time zone the numbers name (UTC+${BRAND_UTC_OFFSET_HOURS}); say "UTC+${BRAND_UTC_OFFSET_HOURS}" and never convert to another city's time.
Findings, rules and evidence are shown to the founder: never mention reference codes like P1 or S2 there; quote a few words of the post or give its date instead.
If the data is thin (few posts or no view counts), say so in a finding instead of guessing.`,
    prompt,
    schema: learnSchema,
    effort: "medium",
    maxTokens: 8000,
  });

  const byRef = new Map(candidates.map((c) => [c.ref, c]));
  const existingSamples = new Set(profile.data.voice_samples.map((s) => s.trim()));
  const room = Math.max(0, MAX_VOICE_SAMPLES - profile.data.voice_samples.length);
  const newSamples = [...new Set(out.voice_samples.map((r) => r.trim()))]
    .map((r) => byRef.get(r)?.text.trim())
    .filter((t): t is string => Boolean(t) && t!.length <= 4000 && !existingSamples.has(t!))
    .slice(0, Math.min(MAX_NEW_SAMPLES, room));

  const known = new Set(rules.data.map((r) => normaliseRule(r.text)));
  const freshRules = out.rules
    .map((r) => ({ kind: r.kind, text: r.text.trim().slice(0, 500), evidence: r.evidence.trim().slice(0, 600) }))
    .filter((r) => {
      const key = normaliseRule(r.text);
      if (!key || known.has(key)) return false;
      known.add(key);
      return true;
    })
    .slice(0, MAX_RULES);

  const snippetByRef = new Map(snippets.map((s) => [s.ref, s]));
  const pickedSnippets = out.snippets
    .map((s) => {
      const c = snippetByRef.get(s.ref.trim());
      return c ? { name: s.name.trim().slice(0, 120) || (c.kind === "header" ? "Header" : "Footer"), text: c.text, kind: c.kind, why: s.why.trim().slice(0, 300), count: c.count, channelId: c.channelId } : null;
    })
    .filter((s): s is NonNullable<typeof s> => s !== null)
    .filter((s, i, all) => all.findIndex((o) => o.text === s.text) === i)
    .slice(0, 4);

  const insights: StoredInsights = {
    findings: out.findings.slice(0, 5).map((f) => ({ headline: f.headline.slice(0, 160), detail: f.detail.slice(0, 600) })),
    style: {
      tone: out.tone.slice(0, 500),
      whatWorks: out.what_works.slice(0, 4).map((s) => s.slice(0, 300)),
      formats: out.formats.slice(0, 4).map((s) => s.slice(0, 300)),
      signaturePhrases: out.signature_phrases.slice(0, 5).map((s) => s.slice(0, 200)),
    },
    snippets: pickedSnippets,
    accounts: accounts.map((a) => ({
      platform: a.platform,
      account: a.account,
      title: a.stats?.title ?? "",
      channelId: a.channelId,
      source: a.stats?.source ?? "",
      postsRead: a.stats?.base.postsRead ?? 0,
      firstPostAt: a.stats?.base.firstPostAt ?? null,
      lastPostAt: a.stats?.base.lastPostAt ?? null,
      postsPerWeek: a.stats?.base.postsPerWeek ?? null,
      medianViews: a.stats?.base.medianViews ?? null,
      bestWeekday: a.stats?.extra.bestWeekday ?? null,
      bestHour: a.stats?.extra.bestHour ?? null,
      bestFormat: a.stats?.extra.bestFormat ?? null,
    })),
    pastedPosts: pastedCount,
    websiteSummary: website,
    voiceSamplesAdded: newSamples.length,
    rulesProposed: freshRules.length,
  };
  return { insights, newSamples, rules: freshRules };
}
