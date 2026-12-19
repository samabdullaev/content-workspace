// Live MCP check for propose_rule / submit_draft / brand_brief against a running app (src/lib/agents/learning.ts).
// Creates a temporary API key for the demo account, calls the MCP server over HTTP, then removes everything
// it created (post, rules, key).
//   node --env-file=.env.local tests/mcp-learning.smoke.mjs [http://localhost:3100]
import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const BASE = process.argv[2] ?? "http://localhost:3100";
const DEMO_EMAIL = "demo@postbrain.test";
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const stamp = Date.now();
let failures = 0;
const check = (name, ok, extra) => {
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && extra !== undefined ? ` → ${JSON.stringify(extra).slice(0, 400)}` : ""}`);
};

async function findUser(email) {
  for (let page = 1; page < 50; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email?.toLowerCase() === email);
    if (user) return user;
    if (data.users.length < 200) return null;
  }
  return null;
}

// Same shape create_api_key() makes; inserted with the service role so no password is needed.
async function tempKey(userId, scope) {
  const key = `pb_live_${randomBytes(32).toString("base64url")}`;
  const { data, error } = await admin
    .from("api_keys")
    .insert({ user_id: userId, name: `mcp smoke ${scope} ${stamp}`, prefix: key.slice(0, 12), key_hash: createHash("sha256").update(key).digest("hex"), scope })
    .select("id")
    .single();
  if (error) throw error;
  return { id: data.id, key };
}

let rpcId = 0;
async function mcp(key, method, params = {}) {
  const res = await fetch(`${BASE}/api/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${key}`, "MCP-Protocol-Version": "2025-06-18" },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method, params }),
  });
  const text = await res.text();
  const json = text.startsWith("{") ? JSON.parse(text) : JSON.parse(text.split("\n").find((l) => l.startsWith("data:")).slice(5));
  return json;
}
const call = async (key, name, args) => {
  const r = await mcp(key, "tools/call", { name, arguments: args });
  const text = r.result?.content?.[0]?.text ?? "";
  let value = text;
  try { value = JSON.parse(text); } catch {}
  return { isError: Boolean(r.result?.isError), value, raw: r };
};

const user = await findUser(DEMO_EMAIL);
if (!user) throw new Error(`${DEMO_EMAIL} not found`);
const write = await tempKey(user.id, "write");
const read = await tempKey(user.id, "read");
const createdPosts = [];
const createdRules = [];
try {
  const init = await mcp(write.key, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "smoke", version: "1" } });
  const instructions = init.result?.instructions ?? "";
  check("initialize returns instructions (brand brain first, propose_rule, submit_draft)", /get_brand_brain/.test(instructions) && /propose_rule/.test(instructions) && /submit_draft/.test(instructions), init);
  const tools = (await mcp(write.key, "tools/list")).result?.tools?.map((t) => t.name) ?? [];
  check("tools/list has propose_rule and submit_draft", tools.includes("propose_rule") && tools.includes("submit_draft"), tools);
  const prompts = (await mcp(write.key, "prompts/list")).result?.prompts?.map((p) => p.name) ?? [];
  check("prompts/list has brand_brief", prompts.includes("brand_brief"), prompts);

  const brands = (await call(write.key, "list_brands", {})).value.brands ?? [];
  const brand = brands.find((b) => b.can_write);
  check("demo has a brand it can write to", Boolean(brand), brands);

  const brief = await mcp(write.key, "prompts/get", { name: "brand_brief", arguments: { brand: brand.id } });
  check("brand_brief returns the brand brain as a message", (brief.result?.messages?.[0]?.content?.text ?? "").includes(brand.name), brief);

  const created = await call(write.key, "create_post", { brand: brand.id, title: `MCP smoke ${stamp}` });
  const postId = created.value.id;
  if (postId) createdPosts.push(postId);
  check("create_post", !created.isError && Boolean(postId), created.value);

  const draft = await call(write.key, "submit_draft", {
    post: postId,
    text: "In today's fast-paced world, our meetup is on [date]. Let's dive in!",
    agent_name: "Claude",
  });
  check("submit_draft stores the draft and moves it to drafting", !draft.isError && draft.value.status === "drafting", draft.value);
  check("submit_draft returns checks: empty slots block approval", draft.value.checks?.empty_slots?.includes("[date]") && Boolean(draft.value.checks?.blocks_approval), draft.value.checks);
  check("submit_draft flags AI-sounding phrases", draft.value.checks?.ai_sounding_phrases?.length >= 1, draft.value.checks);

  const fixed = await call(write.key, "submit_draft", { post: postId, text: `Our meetup is on Friday at 19:00. Bring a friend. ${stamp}`, agent_name: "Claude" });
  check("a clean resubmission is all clear", !fixed.isError && fixed.value.checks?.blocks_approval === null && fixed.value.checks?.ai_sounding_phrases?.length === 0, fixed.value);
  const got = await call(write.key, "get_post", { post: postId });
  const agentOptions = got.value.draft_options?.filter((o) => o.label === "agent") ?? [];
  check("get_post shows one chosen assistant option with its name", agentOptions.length === 1 && agentOptions[0].chosen && agentOptions[0].agent_name === "Claude", got.value.draft_options);
  check("post text equals the submitted draft", got.value.body?.startsWith("Our meetup is on Friday"), got.value.body);

  const ruleText = `Never use hype words like revolutionary (${stamp})`;
  const rule = await call(write.key, "propose_rule", { brand: brand.id, kind: "never", text: ruleText, evidence: "User: don't use hype words", post: postId });
  if (rule.value.rule_id) createdRules.push(rule.value.rule_id);
  check("propose_rule adds a proposed rule", !rule.isError && rule.value.result === "proposed", rule.value);
  const stored = await admin.from("brand_rules").select("source, status, item_id").eq("id", rule.value.rule_id).single();
  check("stored with source agent, status proposed, linked to the post", stored.data?.source === "agent" && stored.data?.status === "proposed" && stored.data?.item_id === postId, stored.data);
  const dupe = await call(write.key, "propose_rule", { brand: brand.id, kind: "never", text: ruleText.toUpperCase() + "!", evidence: "again" });
  check("propose_rule dedupes", !dupe.isError && dupe.value.result === "duplicate", dupe.value);

  const readRule = await call(read.key, "propose_rule", { brand: brand.id, kind: "style", text: `Read key rule ${stamp}`, evidence: "x" });
  check("read-only key cannot propose_rule", readRule.isError, readRule.value);
  const readDraft = await call(read.key, "submit_draft", { post: postId, text: "x" });
  check("read-only key cannot submit_draft", readDraft.isError, readDraft.value);
  const badPost = await call(write.key, "submit_draft", { post: crypto.randomUUID(), text: "x" });
  check("unknown post is refused", badPost.isError && /not found/i.test(badPost.value), badPost.value);
} finally {
  for (const id of createdRules) await admin.from("brand_rules").delete().eq("id", id);
  for (const id of createdPosts) await admin.from("content_items").delete().eq("id", id);
  await admin.from("api_keys").delete().in("id", [write.id, read.id]);
  const left = await admin.from("api_keys").select("id").in("id", [write.id, read.id]);
  console.log(`cleanup: temp keys left = ${left.data?.length ?? "?"}`);
}
console.log(failures === 0 ? "\nMCP learning smoke passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
