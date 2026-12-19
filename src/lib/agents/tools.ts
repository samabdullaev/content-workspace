import "server-only";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { DAILY_AI_LIMIT } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { writeDraftOptions } from "@/lib/ai/draft-options";
import { postProblem } from "@/lib/publish";
import { loadLatestBrief } from "@/lib/research/brief";
import { Constants } from "@/lib/supabase/database.types";
import { itemUrl } from "@/lib/telegram-bot";
import { AgentError, listKeyBrands, requireBrand, requirePost, type Principal } from "./auth";
import { registerLearning, SERVER_INSTRUCTIONS } from "./learning";
import { brandArg, isoDate, MAX_BODY, ok, postArg, run } from "./mcp-helpers";

// The Postbrain MCP server: one fresh instance per HTTP request, bound to the caller's API key.
// Every tool resolves the brand or post through requireBrand / requirePost first (membership, key scope,
// key brand list), then reads or writes with the admin client. The admin client skips the database's
// signed-in guards, so the same rules the app relies on are checked here explicitly: status moves, the
// "approved before scheduled" rule and postProblem() (src/lib/publish.ts).

async function findChannel(p: Principal, projectId: string, ref: string) {
  const { data, error } = await p.admin.from("channels").select("id, name, platform").eq("project_id", projectId);
  if (error) throw new Error(error.message);
  const needle = ref.trim().toLowerCase();
  const channel = data.find((c) => c.id === needle) ?? data.find((c) => c.name.toLowerCase() === needle);
  if (!channel) throw new AgentError(`No channel "${ref}" on this brand. Call list_channels to see them.`);
  return channel;
}

async function channelOf(p: Principal, channelId: string | null) {
  if (!channelId) return null;
  const { data, error } = await p.admin.from("channels").select("platform, external_id").eq("id", channelId).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export function buildMcpServer(p: Principal) {
  const server = new McpServer(
    { name: "postbrain", version: "1.0.0" },
    {
      instructions: SERVER_INSTRUCTIONS,
    },
  );

  server.registerTool(
    "list_brands",
    {
      title: "List brands",
      description: "Lists the brands this API key can use, with your role and whether the key may change posts there.",
      annotations: { readOnlyHint: true },
    },
    () =>
      run(async () => {
        const brands = await listKeyBrands(p);
        return ok({
          brands: brands.map((b) => ({ id: b.project_id, name: b.name, role: b.role, can_write: b.can_write })),
          key_scope: p.scope,
        });
      }),
  );

  server.registerTool(
    "get_brand_brain",
    {
      title: "Get brand brain",
      description:
        "Returns everything Postbrain knows about a brand's voice: positioning, audience, tone, active rules (never/always/style), voice samples, channels, content pillars, glossary, reference posts and the latest market research. ALWAYS call this before writing anything for the brand, and follow every rule in it exactly. Write in the language of the post's channel.",
      inputSchema: z.object({ brand: brandArg }),
      annotations: { readOnlyHint: true },
    },
    ({ brand }) =>
      run(async () => {
        const b = await requireBrand(p, brand);
        const context = await loadBrandContext(b.project_id, p.admin);
        const note = context.onboarded ? "" : "\n\n(Note: this brand hasn't finished setting up its brand brain in Postbrain yet.)";
        return ok(`${context.text}${note}`);
      }),
  );

  server.registerTool(
    "get_market_brief",
    {
      title: "Get market brief",
      description: "Returns the brand's latest market research: audience insights, recommended pillars, competitor signals, opportunities and what to avoid, with sources.",
      inputSchema: z.object({ brand: brandArg }),
      annotations: { readOnlyHint: true },
    },
    ({ brand }) =>
      run(async () => {
        const b = await requireBrand(p, brand);
        const brief = await loadLatestBrief(b.project_id, p.admin);
        if (!brief) return ok("No market research yet for this brand. It can be run in Postbrain (Brain → Market).");
        return ok({ created_at: brief.created_at, brief: brief.brief, sources: brief.sources });
      }),
  );

  server.registerTool(
    "list_channels",
    {
      title: "List channels",
      description: "Lists a brand's channels (Telegram, LinkedIn, Instagram, YouTube, X) with language and whether Postbrain can publish to it directly.",
      inputSchema: z.object({ brand: brandArg }),
      annotations: { readOnlyHint: true },
    },
    ({ brand }) =>
      run(async () => {
        const b = await requireBrand(p, brand);
        const { data, error } = await p.admin
          .from("channels")
          .select("id, name, platform, handle, language, role, external_id")
          .eq("project_id", b.project_id)
          .order("created_at");
        if (error) throw new Error(error.message);
        return ok(
          data.map(({ external_id, ...c }) => ({
            ...c,
            // Only Telegram is posted by Postbrain itself; the chat id stays server-side.
            auto_publish: c.platform === "telegram" && Boolean(external_id),
          })),
        );
      }),
  );

  server.registerTool(
    "list_posts",
    {
      title: "List posts",
      description:
        "Lists a brand's posts, newest planned date first. Filter by status and by planned date range. AI ideas still waiting for the user to add or skip them are left out unless include_ai_ideas is true (they come back with is_suggestion: true).",
      inputSchema: z.object({
        brand: brandArg,
        status: z.enum(Constants.public.Enums.item_status).optional().describe("Only posts in this status."),
        from: isoDate.optional().describe("Planned on or after this date (YYYY-MM-DD)."),
        to: isoDate.optional().describe("Planned on or before this date (YYYY-MM-DD)."),
        limit: z.number().int().min(1).max(100).optional().describe("Default 50."),
        include_ai_ideas: z.boolean().optional().describe("Also list AI ideas waiting on the Calendar for the user to add or skip. Default false."),
      }),
      annotations: { readOnlyHint: true },
    },
    ({ brand, status, from, to, limit, include_ai_ideas }) =>
      run(async () => {
        const b = await requireBrand(p, brand);
        let query = p.admin
          .from("content_items")
          .select("id, title, status, is_suggestion, channel_id, rubric_id, language, planned_for, scheduled_at, published_at")
          .eq("project_id", b.project_id);
        if (!include_ai_ideas) query = query.eq("is_suggestion", false);
        if (status) query = query.eq("status", status);
        if (from) query = query.gte("planned_for", from);
        if (to) query = query.lte("planned_for", to);
        const { data, error } = await query
          .order("planned_for", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false })
          .limit(limit ?? 50);
        if (error) throw new Error(error.message);
        return ok(data);
      }),
  );

  server.registerTool(
    "get_post",
    {
      title: "Get post",
      description:
        "Returns one post: title, notes (the user's own facts), angle (Postbrain's planned direction for an AI idea: not a fact), current text, status, dates, channel, publish result and the AI draft options.",
      inputSchema: z.object({ post: postArg }),
      annotations: { readOnlyHint: true },
    },
    ({ post }) =>
      run(async () => {
        const { post: item, brand } = await requirePost(p, post);
        const { data: options, error } = await p.admin
          .from("draft_options")
          .select("label, agent_name, body, chosen")
          .eq("item_id", item.id)
          .order("created_at");
        if (error) throw new Error(error.message);
        const { raw_input, platform_fields, ...rest } = item;
        return ok({ ...rest, notes: raw_input, platform_fields, brand: brand.name, draft_options: options, app_url: itemUrl(item.project_id, item.id) });
      }),
  );

  server.registerTool(
    "create_post",
    {
      title: "Create post idea",
      description: "Adds a post idea to a brand's plan. Optionally give notes (facts, links, angle), a planned date and a channel (id or name).",
      inputSchema: z.object({
        brand: brandArg,
        title: z.string().trim().min(1).max(200).describe("Short working title."),
        notes: z.string().trim().max(MAX_BODY).optional().describe("Raw notes, facts and links the draft should use."),
        date: isoDate.optional().describe("Planned date (YYYY-MM-DD)."),
        channel: z.string().trim().max(200).optional().describe("Channel id or exact name, from list_channels."),
      }),
    },
    ({ brand, title, notes, date, channel }) =>
      run(async () => {
        const b = await requireBrand(p, brand, { write: true });
        const ch = channel ? await findChannel(p, b.project_id, channel) : null;
        const { data, error } = await p.admin
          .from("content_items")
          .insert({
            project_id: b.project_id,
            title,
            raw_input: notes || null,
            planned_for: date ?? null,
            channel_id: ch?.id ?? null,
            source: "mcp",
            status: "idea",
            created_by: p.userId,
          })
          .select("id, title, status, planned_for, channel_id")
          .single();
        if (error) throw new Error(error.message);
        return ok({ ...data, app_url: itemUrl(b.project_id, data.id) });
      }),
  );

  server.registerTool(
    "write_drafts",
    {
      title: "Write drafts",
      description: `Asks Postbrain's own AI to write three draft options (typical, bold, rare) for a post. Uses one of the user's ${DAILY_AI_LIMIT} daily Postbrain AI actions and takes up to a minute. If you can write yourself, prefer get_brand_brain + submit_draft instead: it saves the user's Postbrain credits. Use this only when the user asks for Postbrain's options.`,
      inputSchema: z.object({
        post: postArg,
        notes: z.string().trim().max(MAX_BODY).optional().describe("Replace the post's notes before drafting."),
      }),
    },
    ({ post, notes }) =>
      run(async () => {
        const { post: item } = await requirePost(p, post, { write: true });
        if (item.status !== "idea" && item.status !== "drafting") {
          throw new AgentError(`Drafts can be written for ideas and posts in drafting; this one is ${item.status}.`);
        }
        const text = notes ?? item.raw_input ?? "";
        if (notes !== undefined && notes !== (item.raw_input ?? "")) {
          const { error } = await p.admin.from("content_items").update({ raw_input: notes }).eq("id", item.id);
          if (error) throw new Error(error.message);
        }
        // Same core as the editor's Draft button, paid from the key owner's daily cap.
        await writeDraftOptions({ db: p.admin, projectId: item.project_id, item, notes: text, payer: { userId: p.userId } });
        const { data: options, error } = await p.admin.from("draft_options").select("label, body").eq("item_id", item.id).order("created_at");
        if (error) throw new Error(error.message);
        return ok({
          post: item.id,
          options,
          next: "Pick one, edit it if needed, then save it with update_post_text.",
        });
      }),
  );

  server.registerTool(
    "update_post_text",
    {
      title: "Update post text",
      description: "Saves the post's text as-is (the version that will be reviewed and published). Only before approval. For a new draft you wrote, use submit_draft instead: it also runs Postbrain's checks and lets Postbrain learn from the user's edits.",
      inputSchema: z.object({ post: postArg, body: z.string().trim().min(1).max(MAX_BODY).describe("The full post text.") }),
    },
    ({ post, body }) =>
      run(async () => {
        const { post: item } = await requirePost(p, post, { write: true });
        if (!["idea", "drafting", "in_review"].includes(item.status)) {
          throw new AgentError(`This post is ${item.status}; its text can't change from here. Move it back to drafting in Postbrain first.`);
        }
        const { data, error } = await p.admin
          .from("content_items")
          .update({ body, ...(item.status === "idea" ? { status: "drafting" as const } : {}) })
          .eq("id", item.id)
          .eq("status", item.status)
          .select("id, status");
        if (error) throw new Error(error.message);
        if (!data.length) throw new AgentError("This post changed meanwhile. Call get_post and try again.");
        return ok({ post: item.id, status: data[0].status, saved: true });
      }),
  );

  server.registerTool(
    "send_for_review",
    {
      title: "Send for review",
      description: "Moves a post with text to 'in review' so a teammate or client approves it in Postbrain.",
      inputSchema: z.object({ post: postArg }),
    },
    ({ post }) =>
      run(async () => {
        const { post: item } = await requirePost(p, post, { write: true });
        if (item.status !== "idea" && item.status !== "drafting") {
          throw new AgentError(`Only ideas and drafts can be sent for review; this post is ${item.status}.`);
        }
        if (!item.body?.trim()) throw new AgentError("The post has no text yet. Save it with update_post_text first.");
        const { data, error } = await p.admin
          .from("content_items")
          .update({ status: "in_review" })
          .eq("id", item.id)
          .eq("status", item.status)
          .select("id");
        if (error) throw new Error(error.message);
        if (!data.length) throw new AgentError("This post changed meanwhile. Call get_post and try again.");
        return ok({ post: item.id, status: "in_review", app_url: itemUrl(item.project_id, item.id) });
      }),
  );

  server.registerTool(
    "schedule_post",
    {
      title: "Schedule post",
      description: "Schedules an approved post to publish to its connected Telegram channel at the given time (ISO 8601 with timezone, e.g. 2026-12-24T09:00:00+05:00).",
      inputSchema: z.object({ post: postArg, at: z.string().datetime({ offset: true }).describe("When to publish (ISO 8601 with offset).") }),
    },
    ({ post, at }) =>
      run(async () => {
        const { post: item } = await requirePost(p, post, { write: true });
        const when = new Date(at);
        if (when.getTime() < Date.now() + 60_000) throw new AgentError("Pick a time at least a minute from now.");
        if (when.getTime() > Date.now() + 365 * 86_400_000) throw new AgentError("Pick a time within the next year.");
        // Same checks as the editor's Schedule (items/[itemId]/actions.ts → checkPublishable).
        if (item.status !== "approved") throw new AgentError("Only approved posts can be scheduled. A person approves it in Postbrain first.");
        const channel = await channelOf(p, item.channel_id);
        const problem = postProblem(item.body, channel?.platform ?? null, item.platform_fields);
        if (problem) throw new AgentError(problem);
        if (!channel || channel.platform !== "telegram" || !channel.external_id) {
          throw new AgentError("Connect this post's Telegram channel first (Channels page in Postbrain).");
        }
        const { data, error } = await p.admin
          .from("content_items")
          .update({ status: "scheduled", scheduled_at: when.toISOString(), publish_error: null })
          .eq("id", item.id)
          .eq("status", "approved")
          .select("id");
        if (error) throw new Error(error.message);
        if (!data.length) throw new AgentError("This post changed meanwhile. Call get_post and try again.");
        return ok({ post: item.id, status: "scheduled", scheduled_at: when.toISOString() });
      }),
  );

  registerLearning(server, p);
  return server;
}
