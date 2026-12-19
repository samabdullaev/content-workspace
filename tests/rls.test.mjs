// Integration test for row-level security against the linked Supabase project.
// Creates two throwaway users, checks isolation and role limits, then deletes everything it made.
// Run: npm run test:rls  (needs .env.local with the Supabase URL, publishable and secret keys)
import { createClient } from "@supabase/supabase-js";
import { agentLearningChecks } from "./rls-agent-learning.mjs";
import { agentsChecks } from "./rls-agents.mjs";
import { autopilotChecks } from "./rls-autopilot.mjs";
import { collabChecks } from "./rls-collab.mjs";
import { composerChecks } from "./rls-composer.mjs";
import { historyChecks } from "./rls-history.mjs";
import { inboxChecks } from "./rls-inbox.mjs";
import { plansChecks } from "./rls-plans.mjs";
import { profileChecks } from "./rls-profile.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const anon = () =>
  createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });

const stamp = Date.now();
const password = "TestPass12345!";
const createdUserIds = [];
let failures = 0;

function check(name, condition) {
  console.log(condition ? "PASS" : "FAIL", name);
  if (!condition) failures += 1;
}

async function signedInUser(label) {
  const email = `rls.${label}.${stamp}@postbrain.test`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  createdUserIds.push(data.user.id);
  const client = anon();
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { client, id: data.user.id };
}

try {
  const a = await signedInUser("a");
  const b = await signedInUser("b");

  const projectA = await a.client.from("projects").insert({ name: "A", type: "startup", owner_id: a.id }).select().single();
  check("A creates a project", !projectA.error);
  const projectB = await b.client.from("projects").insert({ name: "B", type: "community", owner_id: b.id }).select().single();
  check("B creates a project", !projectB.error);

  const brand = await a.client.from("brand_profiles").select("project_id").eq("project_id", projectA.data.id);
  check("brand profile is created with the project", brand.data?.length === 1);

  const peek = await a.client.from("projects").select("id").eq("id", projectB.data.id);
  check("A cannot see B's project", peek.data?.length === 0);

  const channelA = await a.client.from("channels").insert({ project_id: projectA.data.id, platform: "telegram", name: "A tg" }).select().single();
  check("A creates a channel", !channelA.error);

  const cross = await b.client.from("content_items").insert({ project_id: projectB.data.id, channel_id: channelA.data.id, title: "x" });
  check("B cannot reference A's channel", Boolean(cross.error));

  const crossRubric = await b.client.from("rubrics").insert({ project_id: projectB.data.id, channel_id: channelA.data.id, name: "x", goal: "trust", format: "post" });
  check("B's rubric cannot point at A's channel", Boolean(crossRubric.error));

  const sneakInsert = await a.client.from("channels").insert({ project_id: projectA.data.id, platform: "telegram", name: "x", external_id: "-100123" });
  check("user cannot bind a channel to a chat on insert", Boolean(sneakInsert.error));
  const sneakUpdate = await a.client.from("channels").update({ external_id: "-100123" }).eq("id", channelA.data.id);
  check("user cannot bind a channel to a chat on update", Boolean(sneakUpdate.error));
  const channelRename = await a.client.from("channels").update({ name: "A tg renamed" }).eq("id", channelA.data.id).select();
  check("user can still edit other channel fields", channelRename.data?.length === 1);

  const itemB = await b.client.from("content_items").insert({ project_id: projectB.data.id, title: "B item" }).select().single();
  check("B creates an item in its own project", !itemB.error);

  const tamper = await a.client.from("content_items").update({ title: "hacked" }).eq("id", itemB.data.id).select();
  check("A cannot edit B's item", tamper.data?.length === 0);

  const takeover = await b.client.from("projects").update({ owner_id: a.id }).eq("id", projectB.data.id);
  check("project owner cannot be changed", Boolean(takeover.error));

  const rename = await b.client.from("projects").update({ name: "B renamed" }).eq("id", projectB.data.id).select();
  check("owner can rename the project", rename.data?.length === 1);

  const skipApproval = await b.client.from("content_items").update({ status: "scheduled", scheduled_at: new Date().toISOString() }).eq("id", itemB.data.id);
  check("editor cannot schedule an unapproved post", Boolean(skipApproval.error));
  const fakePublish = await b.client.from("content_items").update({ status: "published" }).eq("id", itemB.data.id);
  check("users cannot mark a post published", Boolean(fakePublish.error));
  const insertPublished = await b.client.from("content_items").insert({ project_id: projectB.data.id, title: "x", status: "published" });
  check("users cannot create an already-published post", Boolean(insertPublished.error));

  const fakeError = await b.client.from("content_items").update({ publish_error: "fake" }).eq("id", itemB.data.id);
  check("users cannot write a publish error", Boolean(fakeError.error));
  await admin.from("content_items").update({ publish_error: "Telegram said: chat not found" }).eq("id", itemB.data.id);
  const clearError = await b.client.from("content_items").update({ publish_error: null }).eq("id", itemB.data.id).select("publish_error");
  check("editor can clear a publish error", !clearError.error && clearError.data?.[0]?.publish_error === null);
  const insertWithError = await b.client.from("content_items").insert({ project_id: projectB.data.id, title: "x", publish_error: "x" });
  check("users cannot create a post with a publish error", Boolean(insertWithError.error));

  // Publishing v2: the live-post link and the "as sent" snapshot are written by server code only.
  const serverOnly = {
    published_url: "https://www.linkedin.com/feed/update/urn:li:activity:1",
    published_body: "fake",
    published_buttons: [{ text: "x", url: "https://x.uz" }],
  };
  for (const [column, value] of Object.entries(serverOnly)) {
    const set = await b.client.from("content_items").update({ [column]: value }).eq("id", itemB.data.id);
    check(`users cannot write ${column}`, Boolean(set.error));
    const born = await b.client.from("content_items").insert({ project_id: projectB.data.id, title: "x", [column]: value });
    check(`users cannot create a post with ${column}`, Boolean(born.error));
  }
  const serverMark = await admin.from("content_items").update(serverOnly).eq("id", itemB.data.id).select("published_url");
  check("server code can write the publish snapshot", !serverMark.error && serverMark.data?.[0]?.published_url === serverOnly.published_url);
  const editAfter = await b.client.from("content_items").update({ body: "edited after publishing" }).eq("id", itemB.data.id).select("body");
  check("editor can still edit the body next to a snapshot", !editAfter.error && editAfter.data?.length === 1);
  const badUrl = await admin.from("content_items").update({ published_url: "javascript:alert(1)" }).eq("id", itemB.data.id);
  check("published_url must be an https link", Boolean(badUrl.error));
  const undoMark = await admin.from("content_items").update({ published_url: null, published_body: null, published_buttons: null }).eq("id", itemB.data.id);
  check("server code can clear the publish snapshot", !undoMark.error);

  const itemA = await a.client.from("content_items").insert({ project_id: projectA.data.id, title: "A item" }).select().single();
  check("A creates an item", !itemA.error);
  const ruleFromItem = await b.client
    .from("brand_rules")
    .insert({ project_id: projectB.data.id, item_id: itemB.data.id, kind: "never", text: "No greetings", source: "edit", status: "proposed" })
    .select("item_id")
    .single();
  check("B links a rule to its own item", !ruleFromItem.error && ruleFromItem.data?.item_id === itemB.data.id);
  const crossRule = await b.client
    .from("brand_rules")
    .insert({ project_id: projectB.data.id, item_id: itemA.data.id, kind: "never", text: "x", source: "edit", status: "proposed" });
  check("B's rule cannot point at A's item", Boolean(crossRule.error));
  const peekRules = await a.client.from("brand_rules").select("id").eq("item_id", itemB.data.id);
  check("A cannot see rules from B's item", peekRules.data?.length === 0);

  // Library (assets): tenant isolation, same-project channel, one value, reviewer read-only.
  const assetA = await a.client
    .from("assets")
    .insert({ project_id: projectA.data.id, kind: "snippet", name: "Footer", text_value: "📱 @a", channel_id: channelA.data.id })
    .select()
    .single();
  check("A creates a channel snippet", !assetA.error);
  const peekAsset = await b.client.from("assets").select("id").eq("id", assetA.data.id);
  check("B cannot see A's library", peekAsset.data?.length === 0);
  const plantAsset = await b.client.from("assets").insert({ project_id: projectA.data.id, kind: "glossary", name: "x", text_value: "" });
  check("B cannot add to A's library", Boolean(plantAsset.error));
  const tamperAsset = await b.client.from("assets").update({ text_value: "hacked" }).eq("id", assetA.data.id).select();
  check("B cannot edit A's snippet", tamperAsset.data?.length === 0);
  const crossAsset = await b.client
    .from("assets")
    .insert({ project_id: projectB.data.id, kind: "snippet", name: "x", text_value: "x", channel_id: channelA.data.id });
  check("B's snippet cannot point at A's channel", Boolean(crossAsset.error));
  const noValue = await b.client.from("assets").insert({ project_id: projectB.data.id, kind: "snippet", name: "x" });
  check("an asset needs text or a file", Boolean(noValue.error));
  const assetB = await b.client
    .from("assets")
    .insert({ project_id: projectB.data.id, kind: "reference_post", name: "Ref", text_value: "A post we love" })
    .select()
    .single();
  check("B adds a reference post", !assetB.error);

  // Results: post_metrics and channel_snapshots are tenant-isolated and same-project.
  const metricB = await b.client
    .from("post_metrics")
    .insert({ project_id: projectB.data.id, item_id: itemB.data.id, views: 120, felt_right: true })
    .select("id")
    .single();
  check("B logs results for its own post", !metricB.error);
  const crossMetric = await b.client.from("post_metrics").insert({ project_id: projectB.data.id, item_id: itemA.data.id, views: 1 });
  check("B's results cannot point at A's post", Boolean(crossMetric.error));
  const plantMetric = await b.client.from("post_metrics").insert({ project_id: projectA.data.id, item_id: itemA.data.id, views: 1 });
  check("B cannot log results in A's project", Boolean(plantMetric.error));
  const negativeMetric = await b.client.from("post_metrics").insert({ project_id: projectB.data.id, item_id: itemB.data.id, views: -1 });
  check("results cannot be negative", Boolean(negativeMetric.error));
  const peekMetrics = await a.client.from("post_metrics").select("id").eq("item_id", itemB.data.id);
  check("A cannot see B's results", peekMetrics.data?.length === 0);
  const today = new Date().toISOString().slice(0, 10);
  const snapA = await a.client.from("channel_snapshots").insert({ project_id: projectA.data.id, channel_id: channelA.data.id, captured_on: today, subscribers: 500 });
  check("A logs its channel size", !snapA.error);
  const crossSnap = await b.client.from("channel_snapshots").insert({ project_id: projectB.data.id, channel_id: channelA.data.id, captured_on: today, subscribers: 1 });
  check("B cannot log a size for A's channel", Boolean(crossSnap.error));
  const peekSnap = await b.client.from("channel_snapshots").select("channel_id").eq("channel_id", channelA.data.id);
  check("B cannot see A's channel size", peekSnap.data?.length === 0);

  // Posting times: tenant-isolated, same-project, owners/editors only.
  const slotA = await a.client.from("channel_slots").insert({ project_id: projectA.data.id, channel_id: channelA.data.id, weekday: 1, at: "09:00" });
  check("A adds a posting time to its channel", !slotA.error);
  const crossSlot = await b.client.from("channel_slots").insert({ project_id: projectB.data.id, channel_id: channelA.data.id, weekday: 2, at: "10:00" });
  check("B cannot add a posting time to A's channel", Boolean(crossSlot.error));
  const plantSlot = await b.client.from("channel_slots").insert({ project_id: projectA.data.id, channel_id: channelA.data.id, weekday: 2, at: "10:00" });
  check("B cannot add a posting time in A's project", Boolean(plantSlot.error));
  const peekSlots = await b.client.from("channel_slots").select("weekday").eq("channel_id", channelA.data.id);
  check("B cannot see A's posting times", peekSlots.data?.length === 0);
  const wipeSlots = await b.client.from("channel_slots").delete().eq("channel_id", channelA.data.id).select();
  check("B cannot delete A's posting times", (wipeSlots.data?.length ?? 0) === 0);
  const rpcCross = await b.client.rpc("set_channel_slots", { p_project_id: projectA.data.id, p_channel_id: channelA.data.id, p_slots: [] });
  check("B cannot replace A's posting times via the function", Boolean(rpcCross.error));
  const stillThere = await admin.from("channel_slots").select("weekday").eq("channel_id", channelA.data.id);
  check("A's posting times survive B's attempts", stillThere.data?.length === 1);
  const badDay = await a.client.from("channel_slots").insert({ project_id: projectA.data.id, channel_id: channelA.data.id, weekday: 7, at: "09:00" });
  check("weekday must be 0-6", Boolean(badDay.error));
  const channelB = await b.client.from("channels").insert({ project_id: projectB.data.id, platform: "telegram", name: "B tg" }).select().single();
  const rpcOwn = await b.client.rpc("set_channel_slots", {
    p_project_id: projectB.data.id,
    p_channel_id: channelB.data.id,
    p_slots: [{ weekday: 1, at: "09:00" }, { weekday: 3, at: "19:00" }],
  });
  const ownSlots = await b.client.from("channel_slots").select("weekday").eq("channel_id", channelB.data.id);
  check("B replaces its own posting times", !rpcOwn.error && ownSlots.data?.length === 2);
  const resultsRule = await b.client
    .from("brand_rules")
    .insert({ project_id: projectB.data.id, item_id: itemB.data.id, kind: "style", text: "Open with the number", source: "results", status: "proposed", evidence: "n=3" })
    .select("source")
    .single();
  check("B files a rule proposed from results", !resultsRule.error && resultsRule.data?.source === "results");

  await admin.from("project_members").insert({ project_id: projectB.data.id, user_id: a.id, role: "reviewer" });
  const promote = await b.client.from("project_members").update({ role: "owner" }).eq("project_id", projectB.data.id).eq("user_id", a.id);
  const promoted = await admin.from("project_members").select("role").eq("project_id", projectB.data.id).eq("user_id", a.id).single();
  check("owner cannot make another member an owner", Boolean(promote.error) || promoted.data?.role !== "owner");
  await admin.from("content_items").update({ status: "in_review" }).eq("id", itemB.data.id);

  const reviewerEdit = await a.client.from("content_items").update({ title: "reviewer edit" }).eq("id", itemB.data.id);
  check("reviewer cannot edit content", Boolean(reviewerEdit.error));
  const approve = await a.client.from("content_items").update({ status: "approved" }).eq("id", itemB.data.id).select();
  check("reviewer can approve", !approve.error && approve.data?.length === 1);
  const publish = await a.client.from("content_items").update({ status: "published" }).eq("id", itemB.data.id);
  check("reviewer cannot publish", Boolean(publish.error));
  const reviewerReadsLibrary = await a.client.from("assets").select("id").eq("id", assetB.data.id);
  check("reviewer can read the Library", reviewerReadsLibrary.data?.length === 1);
  const reviewerAddsAsset = await a.client.from("assets").insert({ project_id: projectB.data.id, kind: "glossary", name: "x", text_value: "" });
  check("reviewer cannot add to the Library", Boolean(reviewerAddsAsset.error));
  const reviewerDeletesAsset = await a.client.from("assets").delete().eq("id", assetB.data.id).select();
  check("reviewer cannot delete from the Library", reviewerDeletesAsset.data?.length === 0);
  const reviewerReadsResults = await a.client.from("post_metrics").select("id").eq("item_id", itemB.data.id);
  check("reviewer can read results", reviewerReadsResults.data?.length === 1);
  const reviewerLogs = await a.client.from("post_metrics").insert({ project_id: projectB.data.id, item_id: itemB.data.id, views: 999 });
  check("reviewer cannot log results", Boolean(reviewerLogs.error));
  const reviewerEditsResults = await a.client.from("post_metrics").update({ views: 999 }).eq("id", metricB.data.id).select();
  check("reviewer cannot change results", reviewerEditsResults.data?.length === 0);

  // Telegram bot hub: links, one-time codes, notification outbox, approve-from-Telegram.
  const tgA = 7_000_000_000_000 + (stamp % 1_000_000_000);
  const tgB = tgA + 1;
  const { createHash } = await import("node:crypto");
  const codeHash = createHash("sha256").update(`code-${stamp}`).digest("hex");
  await admin.from("telegram_link_codes").insert({ code_hash: codeHash, user_id: a.id });
  const redeemAsUser = await a.client.rpc("telegram_redeem_link_code", { p_code_hash: codeHash, p_tg_user_id: tgA });
  check("users cannot redeem link codes directly", Boolean(redeemAsUser.error));
  const peekCodes = await a.client.from("telegram_link_codes").select("code_hash");
  check("users cannot read link codes, even their own", !peekCodes.error && peekCodes.data?.length === 0);
  const plantCode = await a.client.from("telegram_link_codes").insert({ code_hash: "0".repeat(64), user_id: a.id });
  check("users cannot create link codes", Boolean(plantCode.error));
  const redeem = await admin.rpc("telegram_redeem_link_code", { p_code_hash: codeHash, p_tg_user_id: tgA });
  check("server redeems a fresh code", redeem.data === a.id);
  const redeemAgain = await admin.rpc("telegram_redeem_link_code", { p_code_hash: codeHash, p_tg_user_id: tgA + 5 });
  check("a link code works only once", !redeemAgain.error && redeemAgain.data === null);
  const expiredHash = createHash("sha256").update(`expired-${stamp}`).digest("hex");
  await admin.from("telegram_link_codes").insert({ code_hash: expiredHash, user_id: b.id, expires_at: new Date(Date.now() - 1000).toISOString() });
  const redeemExpired = await admin.rpc("telegram_redeem_link_code", { p_code_hash: expiredHash, p_tg_user_id: tgB });
  check("an expired link code is refused", !redeemExpired.error && redeemExpired.data === null);
  await admin.from("telegram_links").insert({ user_id: b.id, tg_user_id: tgB });

  const ownLink = await a.client.from("telegram_links").select("user_id");
  check("user reads only their own Telegram link", ownLink.data?.length === 1 && ownLink.data[0].user_id === a.id);
  const peekLink = await a.client.from("telegram_links").select("user_id").eq("user_id", b.id);
  check("A cannot read B's Telegram link", peekLink.data?.length === 0);
  const plantLink = await a.client.from("telegram_links").insert({ user_id: a.id, tg_user_id: tgA + 9 });
  check("users cannot create a Telegram link themselves", Boolean(plantLink.error));
  const tamperLink = await a.client.from("telegram_links").update({ tg_user_id: tgA + 9 }).eq("user_id", a.id).select();
  check("users cannot rewrite their Telegram id", Boolean(tamperLink.error) || tamperLink.data?.length === 0);
  const deleteOther = await a.client.from("telegram_links").delete().eq("user_id", b.id).select();
  check("A cannot disconnect B", deleteOther.data?.length === 0);
  const anonLinks = await anon().from("telegram_links").select("user_id");
  check("anon cannot read Telegram links", anonLinks.data?.length === 0 || Boolean(anonLinks.error));

  // B (owner) sends a post to review: A (reviewer, linked) is notified, B (the sender) is not.
  const reviewItem = await b.client.from("content_items").insert({ project_id: projectB.data.id, title: "Needs review", status: "drafting" }).select().single();
  await b.client.from("content_items").update({ status: "in_review" }).eq("id", reviewItem.data.id);
  const aNotes = await a.client.from("notifications").select("kind, item_id").eq("item_id", reviewItem.data.id);
  check("reviewer gets a review request", aNotes.data?.length === 1 && aNotes.data[0].kind === "review_requested");
  const bNotes = await b.client.from("notifications").select("id").eq("item_id", reviewItem.data.id);
  check("the sender is not notified of their own action", bNotes.data?.length === 0);
  const peekNotes = await b.client.from("notifications").select("id").eq("user_id", a.id);
  check("B cannot read A's notifications", peekNotes.data?.length === 0);
  const plantNote = await a.client.from("notifications").insert({ user_id: a.id, project_id: projectB.data.id, kind: "approved" });
  check("users cannot write notifications", Boolean(plantNote.error));
  const anonNotes = await anon().from("notifications").select("id");
  check("anon cannot read notifications", anonNotes.data?.length === 0 || Boolean(anonNotes.error));

  // Approve from Telegram: only via the server, only members, only posts in review.
  const approveAsUser = await a.client.rpc("telegram_approve_item", { p_item_id: reviewItem.data.id, p_user_id: a.id });
  check("users cannot call the Telegram approve function", Boolean(approveAsUser.error));
  const outsider = await admin.rpc("telegram_approve_item", { p_item_id: itemA.data.id, p_user_id: b.id });
  check("a member of another brand cannot approve through Telegram", outsider.data === "not_member");
  const tgApprove = await admin.rpc("telegram_approve_item", { p_item_id: reviewItem.data.id, p_user_id: a.id });
  check("reviewer approves through Telegram", tgApprove.data === "approved");
  const twice = await admin.rpc("telegram_approve_item", { p_item_id: reviewItem.data.id, p_user_id: a.id });
  check("a post can't be approved twice", twice.data === "not_in_review");
  const approvedNote = await b.client.from("notifications").select("kind").eq("item_id", reviewItem.data.id);
  check("owner is told the post was approved", approvedNote.data?.some((n) => n.kind === "approved"));
  const selfNote = await a.client.from("notifications").select("kind").eq("item_id", reviewItem.data.id).eq("kind", "approved");
  check("the Telegram approver is not notified of their own approval", selfNote.data?.length === 0);
  await admin.from("content_items").update({ status: "in_review" }).eq("id", reviewItem.data.id);
  await admin.from("project_members").delete().eq("project_id", projectB.data.id).eq("user_id", a.id);
  const removed = await admin.rpc("telegram_approve_item", { p_item_id: reviewItem.data.id, p_user_id: a.id });
  check("a removed member cannot approve through Telegram", removed.data === "not_member");
  // Restore A as B's reviewer for the checks that follow.
  await admin.from("project_members").insert({ project_id: projectB.data.id, user_id: a.id, role: "reviewer" });
  const reviewerSlots = await a.client.from("channel_slots").insert({ project_id: projectB.data.id, channel_id: channelB.data.id, weekday: 5, at: "12:00" });
  check("reviewer cannot add posting times", Boolean(reviewerSlots.error));
  const reviewerReadsSlots = await a.client.from("channel_slots").select("weekday").eq("channel_id", channelB.data.id);
  check("reviewer can read posting times", reviewerReadsSlots.data?.length === 2);
  const reviewerRpc = await a.client.rpc("set_channel_slots", { p_project_id: projectB.data.id, p_channel_id: channelB.data.id, p_slots: [] });
  check("reviewer cannot replace posting times", Boolean(reviewerRpc.error));
  // Market briefs: written only by server code (admin client); members read; nobody rewrites history.
  const ownerInsertsBrief = await a.client.from("market_briefs").insert({ project_id: projectA.data.id, brief: { market_summary: "A" } });
  check("users cannot write market briefs directly (server only)", Boolean(ownerInsertsBrief.error));
  const briefA = await admin.from("market_briefs").insert({ project_id: projectA.data.id, brief: { market_summary: "A" }, created_by: a.id }).select("id").single();
  const peekBrief = await b.client.from("market_briefs").select("id").eq("id", briefA.data.id);
  check("B cannot read A's market brief", peekBrief.data?.length === 0);
  const plantBrief = await b.client.from("market_briefs").insert({ project_id: projectA.data.id, brief: { market_summary: "x" } });
  check("B cannot add a market brief to A's project", Boolean(plantBrief.error));
  const briefB = await admin.from("market_briefs").insert({ project_id: projectB.data.id, brief: { market_summary: "B" }, created_by: b.id }).select("id").single();
  const rewriteBrief = await b.client.from("market_briefs").update({ brief: { market_summary: "rewritten" } }).eq("id", briefB.data.id).select();
  check("market briefs cannot be rewritten", Boolean(rewriteBrief.error) || rewriteBrief.data?.length === 0);
  const deleteBrief = await b.client.from("market_briefs").delete().eq("id", briefB.data.id).select();
  check("market briefs cannot be deleted by users", Boolean(deleteBrief.error) || deleteBrief.data?.length === 0);
  const badBrief = await admin.from("market_briefs").insert({ project_id: projectB.data.id, brief: ["not", "an", "object"] });
  check("a market brief must be an object (even for server code)", Boolean(badBrief.error));
  const reviewerReadsBrief = await a.client.from("market_briefs").select("id").eq("id", briefB.data.id);
  check("reviewer can read the market brief", reviewerReadsBrief.data?.length === 1);
  const reviewerAddsBrief = await a.client.from("market_briefs").insert({ project_id: projectB.data.id, brief: { market_summary: "x" } });
  check("reviewer cannot run (store) market research", Boolean(reviewerAddsBrief.error));
  const anonBriefs = await anon().from("market_briefs").select("id");
  check("anon cannot read market briefs", anonBriefs.data?.length === 0 || Boolean(anonBriefs.error));
  await autopilotChecks({ admin, anon, signedInUser, check, a, b, projectA, projectB });
  await collabChecks({ admin, anon, signedInUser, check, a, b, projectA, projectB, itemA });
  await historyChecks({ admin, anon, check, a, b, projectA, projectB, channelA });
  await inboxChecks({ admin, anon, signedInUser, check, a, b, projectA, projectB });
  await profileChecks({ anon, check, a, b, projectA, projectB });
  await composerChecks({ check, a, b, projectA, projectB });
  await agentsChecks({ admin, anon, signedInUser, check, a, b, projectB });
  await plansChecks({ admin, anon, signedInUser, check, a, b, projectB });
  await agentLearningChecks({ admin, signedInUser, check, a, b, projectA, projectB });
  const traction = await admin.rpc("admin_traction");
  check("server code reads aggregate traction", !traction.error && typeof traction.data?.signups === "number" && traction.data.signups >= 2);
} catch (error) {
  failures += 1;
  console.error("ERROR", error.message);
} finally {
  for (const id of createdUserIds) {
    await admin.from("projects").delete().eq("owner_id", id);
    await admin.auth.admin.deleteUser(id);
  }
}

console.log(failures === 0 ? "\nAll RLS checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
