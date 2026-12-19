// End-to-end check of the Telegram bot hub against the local dev server + linked Supabase.
// Run: node --env-file=.env.local tests/telegram-bot.test.mjs [http://localhost:3100]  (dev server must be running)
// Uses a throwaway user and a fake Telegram id (sends to it fail with "chat not found", which is expected).
import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const base = process.argv[2] ?? "http://localhost:3100";
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const stamp = Date.now();
const tgId = 8_000_000_000_000 + (stamp % 1_000_000_000);
let failures = 0;
const check = (name, ok) => { console.log(ok ? "PASS" : "FAIL", name); if (!ok) failures += 1; };

const hook = (update) =>
  fetch(`${base}/api/telegram/webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": secret },
    body: JSON.stringify(update),
  });
const msg = (id, text, extra = {}) => ({ update_id: id, message: { message_id: id, date: 1, from: { id: tgId, is_bot: false }, chat: { id: tgId, type: "private" }, text, ...extra } });

const users = [];
try {
  const mk = async (label) => {
    const { data, error } = await admin.auth.admin.createUser({ email: `bot.${label}.${stamp}@postbrain.test`, password: "TestPass12345!", email_confirm: true });
    if (error) throw error;
    users.push(data.user.id);
    return data.user.id;
  };
  const owner = await mk("owner");
  const reviewer = await mk("reviewer");
  const { data: project } = await admin.from("projects").insert({ name: `Bot test ${stamp}`, type: "startup", owner_id: owner }).select().single();
  await admin.from("project_members").insert({ project_id: project.id, user_id: reviewer, role: "reviewer" });

  // 1. Link the reviewer with a one-time code.
  const code = randomBytes(24).toString("base64url");
  await admin.from("telegram_link_codes").insert({ code_hash: createHash("sha256").update(code).digest("hex"), user_id: reviewer });
  check("webhook accepts /start <code>", (await hook(msg(1, `/start ${code}`))).status === 200);
  const { data: link } = await admin.from("telegram_links").select("user_id, tg_user_id").eq("user_id", reviewer).maybeSingle();
  check("account linked", link?.tg_user_id === tgId);
  await hook(msg(2, `/start ${code}`));
  const { count: links } = await admin.from("telegram_links").select("user_id", { count: "exact", head: true }).eq("tg_user_id", tgId);
  check("reused code changes nothing", links === 1);

  // 2. A reviewer can't capture ideas (no editable brand).
  await hook(msg(3, "Reviewer idea"));
  const { count: revIdeas } = await admin.from("content_items").select("id", { count: "exact", head: true }).eq("project_id", project.id).eq("raw_input", "Reviewer idea");
  check("reviewer's text does not create an idea", revIdeas === 0);

  // 3. Promote to editor: the single editable brand gets the idea.
  await admin.from("project_members").update({ role: "editor" }).eq("project_id", project.id).eq("user_id", reviewer);
  await hook(msg(4, "Launch recap idea\nwith details"));
  const { data: ideas } = await admin.from("content_items").select("id, title, source, status, created_by").eq("project_id", project.id).eq("source", "capture_bot");
  check("plain text creates an idea", ideas?.length === 1 && ideas[0].title === "Launch recap idea" && ideas[0].status === "idea" && ideas[0].created_by === reviewer);

  // 4. Forged capture callback for a brand the user isn't in.
  const { data: other } = await admin.from("projects").insert({ name: `Other ${stamp}`, type: "other", owner_id: owner }).select().single();
  await hook({ update_id: 5, callback_query: { id: "c1", from: { id: tgId, is_bot: false }, data: `cap:${other.id}`, message: { message_id: 9, date: 1, chat: { id: tgId, type: "private" }, reply_to_message: { message_id: 4, from: { id: tgId, is_bot: false }, chat: { id: tgId, type: "private" }, text: "sneaky" } } } });
  const { count: sneaky } = await admin.from("content_items").select("id", { count: "exact", head: true }).eq("project_id", other.id);
  check("callback for a foreign brand creates nothing", sneaky === 0);

  // 5. Owner sends a post to review (as server, actor null) → linked editor gets a notification.
  const { data: item } = await admin.from("content_items").insert({ project_id: project.id, title: "Review me", body: "Body text", status: "drafting" }).select().single();
  await admin.from("content_items").update({ status: "in_review" }).eq("id", item.id);
  const { data: notes } = await admin.from("notifications").select("id, kind, user_id").eq("item_id", item.id);
  check("in_review enqueues a review request for the linked member", notes?.length === 1 && notes[0].kind === "review_requested" && notes[0].user_id === reviewer);

  // 6. Approve callback from a different Telegram id is refused; from the linked one it approves.
  const approveCb = (from) => ({ update_id: 6, callback_query: { id: "c2", from: { id: from, is_bot: false }, data: `approve:${item.id}`, message: { message_id: 10, date: 1, chat: { id: from, type: "private" }, text: "Review me" } } });
  await hook(approveCb(tgId + 1));
  let { data: state } = await admin.from("content_items").select("status").eq("id", item.id).single();
  check("unlinked Telegram user cannot approve", state.status === "in_review");
  await hook(approveCb(tgId));
  ({ data: state } = await admin.from("content_items").select("status").eq("id", item.id).single());
  check("linked member approves from Telegram", state.status === "approved");

  // 7. Cron: rejects bad auth; sends (fails on fake chat → kept for retry or skipped as stale).
  const unauth = await fetch(`${base}/api/cron/notify`, { method: "POST", headers: { authorization: "Bearer nope" } });
  check("cron rejects a wrong secret", unauth.status === 401);
  const run = await fetch(`${base}/api/cron/notify`, { method: "POST", headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  const body = await run.json();
  check("cron runs", run.status === 200);
  console.log("cron result:", JSON.stringify(body));
  if (!body.held) {
    const { data: after } = await admin.from("notifications").select("error, sent_at").eq("item_id", item.id).eq("kind", "review_requested").single();
    check("stale review request (post already approved) is skipped, not sent", after.error === "skipped: stale" && after.sent_at === null);
  }

  // 8. /stop disables notifications.
  await hook(msg(7, "/stop"));
  const { data: stopped } = await admin.from("telegram_links").select("enabled").eq("user_id", reviewer).single();
  check("/stop turns notifications off", stopped.enabled === false);
} catch (err) {
  failures += 1;
  console.error("ERROR", err);
} finally {
  for (const id of users) {
    await admin.from("projects").delete().eq("owner_id", id);
    await admin.auth.admin.deleteUser(id);
  }
}
console.log(failures === 0 ? "\nAll bot checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures ? 1 : 0);
