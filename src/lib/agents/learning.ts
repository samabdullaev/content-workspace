import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { findAiPhrases, findSlots } from "@/lib/ai/style";
import { loadBrandContext } from "@/lib/ai/context";
import { LANGUAGE_LABELS } from "@/lib/constants";
import { checkPlatform, type Platform } from "@/lib/platform-specs";
import { postProblem } from "@/lib/publish";
import { appendSignature, signatureFor } from "@/lib/signatures";
import { Constants, type Database } from "@/lib/supabase/database.types";
import { itemUrl } from "@/lib/telegram-bot";
import { detectUzScript } from "@/lib/uzbek-script";
import { AgentError, requireBrand, requirePost, type Principal } from "./auth";
import { brandArg, MAX_BODY, ok, postArg, rpcError, run } from "./mcp-helpers";

// "Keep the brain in Postbrain, let people write wherever they like" (docs/decisions.md). The user's own
// assistant writes with the user's own tokens; Postbrain keeps the brand brain and learns from two signals
// the assistant sends on purpose, never from the chat itself:
// - propose_rule: the user corrected the assistant ("no hype words") → a proposed rule, source 'agent',
//   shown in Brain and Home as "From your AI assistant" for the user to accept or dismiss.
// - submit_draft: the assistant's finished draft becomes the post's chosen draft option (label 'agent'), so
//   the editor's learn-from-edit step later learns from what the user changed in it.
// No AI call on Postbrain's side here. Writes go through server-only database functions keyed by the API key
// (supabase/migrations/20261220020100_agent_learning.sql), which re-check the key's brand access.

export const SERVER_INSTRUCTIONS = [
  "Postbrain is a content workspace for founders with several brands. Postbrain keeps each brand's brain (voice, audience, rules learned from the user's edits and corrections, market research); you do the writing, with the user's own tokens.",
  "Rules for writing posts:",
  "1. ALWAYS call get_brand_brain for the brand before writing anything, and follow its rules exactly: never-rules are hard bans, always-rules are musts, style rules shape the voice.",
  "2. Write in the brand's / channel's language (English, Uzbek Latin, Uzbek Cyrillic or Russian), not the language of this chat.",
  "3. Never invent facts, numbers, names, dates, prices or quotes. Where a fact is missing, leave a visible [slot] such as [date] or [speaker name] for the user to fill.",
  "4. Prefer writing the draft yourself and saving it with submit_draft over write_drafts: it saves the user's Postbrain credits. submit_draft returns Postbrain's checks (empty slots, platform limits, AI-sounding phrases); fix what they flag and submit again.",
  "5. When the user corrects you or states a lasting preference about the brand's writing (e.g. \"don't use hype words\", \"always end with the meetup time\"), call propose_rule with a short general rule and the user's own words as evidence. The user approves it in Postbrain. Don't propose one-off edits or anything that isn't about the brand's voice.",
  "6. A person approves every post in Postbrain; you can't approve. Workflow: create_post (idea) → get_brand_brain → submit_draft → send_for_review → approved in Postbrain → schedule_post.",
].join("\n");

type Channel = { platform: Platform; language: Database["public"]["Enums"]["content_language"] } | null;
type CheckRowOut = { check: string; value: string; status: "warn" | "info"; hint?: string };

/** Postbrain's deterministic checks (same rules as the editor's Checks panel and the approve/publish guards). */
export function draftChecks(body: string, channel: Channel, platformFields: unknown) {
  const platform = channel?.platform ?? null;
  const blocker = postProblem(body, platform, platformFields);
  const platformRows: CheckRowOut[] = checkPlatform(platform ?? "telegram", body, platformFields)
    .filter((r) => r.status !== "ok")
    .map((r) => ({ check: r.label, value: r.value, status: r.status as "warn" | "info", ...(r.hint ? { hint: r.hint } : {}) }));
  const notes: string[] = [];
  const language = channel?.language;
  if (language === "uz" && detectUzScript(body) === "cyrl") notes.push("The channel is Uzbek Latin but the draft is mostly Cyrillic.");
  if (language === "uz_cyrl" && detectUzScript(body) !== "cyrl") notes.push("The channel is Uzbek Cyrillic but the draft is mostly Latin.");
  const slots = findSlots(body).map((s) => s.text);
  const aiPhrases = findAiPhrases(body);
  return {
    // Null when the post could be approved as-is; otherwise the first thing that blocks approval.
    blocks_approval: blocker,
    empty_slots: slots,
    ai_sounding_phrases: aiPhrases,
    platform: platformRows,
    language: language ? LANGUAGE_LABELS[language] : null,
    language_notes: notes,
    all_clear: !blocker && aiPhrases.length === 0 && notes.length === 0 && platformRows.every((r) => r.status !== "warn"),
  };
}

async function starredSignature(p: Principal, projectId: string, channelId: string | null) {
  const { data, error } = await p.admin
    .from("assets")
    .select("channel_id, text_value")
    .eq("project_id", projectId)
    .eq("kind", "snippet")
    .eq("auto_append", true);
  if (error) throw new Error(error.message);
  return signatureFor(data, channelId)?.text_value ?? null;
}

export function registerLearning(server: McpServer, p: Principal) {
  server.registerTool(
    "propose_rule",
    {
      title: "Propose a brand rule",
      description:
        "Call this when the user corrects your writing or states a lasting preference for the brand (e.g. \"don't use hype words\", \"always end with the meetup time\"). " +
        "Adds a PROPOSED rule to the brand brain; the user accepts or dismisses it in Postbrain, so it only takes effect after their approval. " +
        "kind: never (a ban), always (a must), style (how to write). text: one short, general rule in the brand's language or English. " +
        "evidence: what the user actually said or changed, in their words (up to 600 characters). post: the post you were working on, if any. " +
        "Duplicates of existing rules (active, proposed or dismissed) are not added again. Needs a read-and-write key and an owner/editor role.",
      inputSchema: z.object({
        brand: brandArg,
        kind: z.enum(Constants.public.Enums.rule_kind).describe("never | always | style"),
        text: z.string().trim().min(3).max(500).describe("The rule, short and general, e.g. \"Never use hype words like 'revolutionary'\"."),
        evidence: z.string().trim().min(1).max(600).describe("The user's own words or change that led to this rule."),
        post: postArg.optional().describe("Post id (UUID) the correction was about, if any."),
      }),
    },
    ({ brand, kind, text, evidence, post }) =>
      run(async () => {
        const b = await requireBrand(p, brand, { write: true });
        const item = post ? (await requirePost(p, post)).post : null;
        if (item && item.project_id !== b.project_id) throw new AgentError("That post belongs to another brand.");
        const { data, error } = await p.admin.rpc("agent_propose_rule", {
          p_key_id: p.keyId,
          p_project_id: b.project_id,
          p_kind: kind,
          p_text: text,
          p_evidence: evidence,
          ...(item ? { p_item_id: item.id } : {}),
        });
        if (error) throw rpcError(error);
        const result = data as { result: "proposed" | "duplicate"; rule_id: string; status: string };
        return ok(
          result.result === "proposed"
            ? { ...result, next: "Proposed. Tell the user they can accept it in Postbrain (Brain → Rules, or Home). Until then, just follow it in this chat." }
            : {
                ...result,
                next:
                  result.status === "dismissed"
                    ? "The user dismissed this rule before, so it wasn't proposed again."
                    : result.status === "active"
                      ? "This rule is already active in the brand brain."
                      : "This rule is already waiting for the user's answer.",
              },
        );
      }),
  );

  server.registerTool(
    "submit_draft",
    {
      title: "Submit a draft you wrote",
      description:
        "Saves a post draft YOU wrote (after reading get_brand_brain) as the post's chosen draft, sets the post text to it and moves it to drafting. " +
        "No Postbrain AI credits are used. Returns Postbrain's checks: what blocks approval (empty [slots], platform limits), AI-sounding phrases and language issues; fix them and call submit_draft again (it replaces your previous submission). " +
        "When the user later edits the draft in Postbrain, Postbrain learns rules from their edits. The brand's starred signature is appended automatically if missing. " +
        "Works on ideas and posts in drafting or review. Needs a read-and-write key and an owner/editor role.",
      inputSchema: z.object({
        post: postArg,
        text: z.string().trim().min(1).max(MAX_BODY).describe("The full post text, in the channel's language. Leave [slots] for facts you don't have."),
        agent_name: z.string().trim().min(1).max(40).optional().describe("Your name as the user knows you, e.g. \"Claude\" or \"Cursor\"."),
      }),
    },
    ({ post, text, agent_name }) =>
      run(async () => {
        const { post: item } = await requirePost(p, post, { write: true });
        const { data: channel, error: channelError } = item.channel_id
          ? await p.admin.from("channels").select("platform, language").eq("id", item.channel_id).maybeSingle()
          : { data: null, error: null };
        if (channelError) throw new Error(channelError.message);
        const body = appendSignature(text, await starredSignature(p, item.project_id, item.channel_id));
        const { data, error } = await p.admin.rpc("agent_submit_draft", {
          p_key_id: p.keyId,
          p_item_id: item.id,
          p_body: body,
          ...(agent_name ? { p_agent_name: agent_name } : {}),
        });
        if (error) throw rpcError(error);
        const saved = data as { option_id: string; status: string; previous_status: string };
        const checks = draftChecks(body, channel, item.platform_fields);
        return ok({
          post: item.id,
          status: saved.status,
          ...(saved.previous_status === "in_review" ? { note: "The post was in review; it's back in drafting. Call send_for_review when it's ready." } : {}),
          signature_appended: body !== text,
          checks,
          next: checks.all_clear
            ? "Looks good. Show it to the user; when they're happy, call send_for_review (or they approve it in Postbrain)."
            : "Fix what the checks flag (keep [slots] only for facts the user must give you), then submit_draft again.",
          app_url: itemUrl(item.project_id, item.id),
        });
      }),
  );

  server.registerPrompt(
    "brand_brief",
    {
      title: "Write for a brand",
      description: "Loads a brand's brain (voice, rules, audience, research) and Postbrain's writing rules into the conversation.",
      argsSchema: z.object({ brand: brandArg }),
    },
    async ({ brand }) => {
      const b = await requireBrand(p, brand);
      const context = await loadBrandContext(b.project_id, p.admin);
      return {
        description: `Brand brain for ${b.name}`,
        messages: [
          {
            role: "user" as const,
            content: {
              type: "text" as const,
              text: `${SERVER_INSTRUCTIONS}\n\nYou're writing for ${b.name}. Here is its brand brain from Postbrain:\n\n${context.text}`,
            },
          },
        ],
      };
    },
  );
}
