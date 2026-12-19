// AI agents & API checks (api_keys, webhooks, webhook_deliveries), called from rls.test.mjs.
// Migration: supabase/migrations/20261220003000_agents_api.sql.

export async function agentsChecks({ admin, anon, signedInUser, check, a, b, projectB }) {
  const B = projectB.data.id; // b owns B
  const reviewer = await signedInUser("agents-reviewer");
  await admin.from("project_members").insert({ project_id: B, user_id: reviewer.id, role: "reviewer" });
  const B2 = (await b.client.from("projects").insert({ name: `B2 ${Date.now()}`, type: "startup", owner_id: b.id }).select("id").single()).data?.id;
  check("B creates a second brand for key limits", Boolean(B2));

  // ---------- API keys: creation and visibility ----------
  const created = await a.client.rpc("create_api_key", { p_name: "a laptop", p_scope: "write" });
  const aKey = created.data?.key;
  check("user creates an API key and gets the raw key once", !created.error && /^pb_live_[A-Za-z0-9_-]{43}$/.test(aKey ?? ""));
  const own = await a.client.from("api_keys").select("id, name, prefix, scope, project_ids, revoked_at").eq("id", created.data?.id);
  check("user lists their own key (prefix only)", own.data?.length === 1 && aKey?.startsWith(own.data[0].prefix));
  const hash = await a.client.from("api_keys").select("key_hash").eq("id", created.data?.id);
  check("user cannot read the key hash", Boolean(hash.error));
  const counters = await a.client.from("api_keys").select("rate_window_count").eq("id", created.data?.id);
  check("user cannot read the rate-limit counters", Boolean(counters.error));
  const star = await a.client.from("api_keys").select("*");
  check("select * on api_keys is refused (hash column hidden)", Boolean(star.error));
  const peek = await b.client.from("api_keys").select("id").eq("id", created.data?.id);
  check("another user cannot see someone's keys", peek.data?.length === 0);
  const anonPeek = await anon().from("api_keys").select("id");
  check("anon cannot read API keys", Boolean(anonPeek.error) || anonPeek.data?.length === 0);
  const anonCreate = await anon().rpc("create_api_key", { p_name: "x", p_scope: "read" });
  check("anon cannot create an API key", Boolean(anonCreate.error));
  const directInsert = await a.client
    .from("api_keys")
    .insert({ user_id: a.id, name: "x", prefix: "pb_live_abcd", key_hash: "0".repeat(64), scope: "write" });
  check("users cannot insert keys directly (no chosen hash)", Boolean(directInsert.error));
  const directUnrevoke = await a.client.from("api_keys").update({ revoked_at: null, scope: "write" }).eq("id", created.data?.id).select();
  check("users cannot update keys directly", Boolean(directUnrevoke.error) || directUnrevoke.data?.length === 0);
  const foreignBrand = await a.client.rpc("create_api_key", { p_name: "x", p_scope: "read", p_project_ids: [B2] });
  check("a key cannot be limited to a brand you're not on", Boolean(foreignBrand.error));
  const emptyName = await a.client.rpc("create_api_key", { p_name: "  ", p_scope: "read" });
  check("a key needs a name", Boolean(emptyName.error));

  // ---------- API keys: server-side resolution ----------
  const userCalls = await a.client.rpc("api_key_authenticate", { p_key: aKey, p_per_minute: 60 });
  check("signed-in users cannot call api_key_authenticate", Boolean(userCalls.error));
  const userBrands = await a.client.rpc("api_key_brands", { p_key_id: created.data?.id });
  check("signed-in users cannot call api_key_brands", Boolean(userBrands.error));
  const resolved = await admin.rpc("api_key_authenticate", { p_key: aKey, p_per_minute: 60 });
  check("server resolves a valid key to its user", resolved.data?.length === 1 && resolved.data[0].user_id === a.id && resolved.data[0].rate_limited === false);
  const wrong = await admin.rpc("api_key_authenticate", { p_key: `pb_live_${"A".repeat(43)}`, p_per_minute: 60 });
  check("an unknown key resolves to nothing", !wrong.error && wrong.data?.length === 0);
  const malformed = await admin.rpc("api_key_authenticate", { p_key: "pb_live_short", p_per_minute: 60 });
  check("a malformed key resolves to nothing", !malformed.error && malformed.data?.length === 0);
  const used = await a.client.from("api_keys").select("last_used_at").eq("id", created.data?.id).single();
  check("using a key records last_used_at", Boolean(used.data?.last_used_at));
  const aBrands = await admin.rpc("api_key_brands", { p_key_id: created.data?.id });
  check("an unlimited key reaches only its user's brands", aBrands.data?.length > 0 && aBrands.data.every((r) => r.project_id !== B2));

  // Brand limit: b's key for B only never sees B2.
  const bLimited = await b.client.rpc("create_api_key", { p_name: "B only", p_scope: "write", p_project_ids: [B] });
  const bLimitedBrands = await admin.rpc("api_key_brands", { p_key_id: bLimited.data?.id });
  check("a key limited to one brand reaches only that brand", bLimitedBrands.data?.length === 1 && bLimitedBrands.data[0].project_id === B && bLimitedBrands.data[0].can_write === true);
  const bRead = await b.client.rpc("create_api_key", { p_name: "read", p_scope: "read" });
  const bReadBrands = await admin.rpc("api_key_brands", { p_key_id: bRead.data?.id });
  check("a read key can't write even for the owner", bReadBrands.data?.length >= 2 && bReadBrands.data.every((r) => r.can_write === false));

  // Reviewer: a write key still can't write on a brand where the user is a reviewer.
  const rKey = await reviewer.client.rpc("create_api_key", { p_name: "reviewer", p_scope: "write" });
  const rBrands = await admin.rpc("api_key_brands", { p_key_id: rKey.data?.id });
  check("a reviewer's write key is read-only on that brand", rBrands.data?.length === 1 && rBrands.data[0].role === "reviewer" && rBrands.data[0].can_write === false);
  // Membership is read live: removing the reviewer removes the key's access at once.
  await admin.from("project_members").delete().eq("project_id", B).eq("user_id", reviewer.id);
  const rAfter = await admin.rpc("api_key_brands", { p_key_id: rKey.data?.id });
  check("a removed member's key loses the brand immediately", rAfter.data?.length === 0);
  await admin.from("project_members").insert({ project_id: B, user_id: reviewer.id, role: "reviewer" });

  // Rate limit and revocation.
  const limited = [];
  for (let i = 0; i < 3; i += 1) limited.push((await admin.rpc("api_key_authenticate", { p_key: aKey, p_per_minute: 1 })).data?.[0]?.rate_limited);
  check("a key past its per-minute limit is flagged", limited.at(-1) === true);
  const otherRevoke = await b.client.rpc("revoke_api_key", { p_id: created.data?.id });
  check("another user cannot revoke someone's key", otherRevoke.data === false);
  const revoke = await a.client.rpc("revoke_api_key", { p_id: created.data?.id });
  check("user revokes their key", revoke.data === true);
  const afterRevoke = await admin.rpc("api_key_authenticate", { p_key: aKey, p_per_minute: 60 });
  check("a revoked key is rejected", !afterRevoke.error && afterRevoke.data?.length === 0);
  const brandsAfterRevoke = await admin.rpc("api_key_brands", { p_key_id: created.data?.id });
  check("a revoked key reaches no brands", brandsAfterRevoke.data?.length === 0);

  // ---------- webhooks ----------
  const events = ["post.published", "post.failed", "review.approved", "review.changes_requested", "autopilot.ready"];
  const hook = await b.client.rpc("create_webhook", { p_project_id: B, p_url: "https://example.com/postbrain-rls-test", p_events: events });
  check("owner adds a webhook and gets the signing secret once", !hook.error && /^whsec_[A-Za-z0-9_-]{43}$/.test(hook.data?.secret ?? ""));
  const hookId = hook.data?.id;
  const listed = await b.client.from("webhooks").select("id, url, events, active").eq("id", hookId);
  check("owner lists the webhook", listed.data?.length === 1);
  const secretRead = await b.client.from("webhooks").select("secret").eq("id", hookId);
  check("owner cannot read the signing secret", Boolean(secretRead.error));
  const reviewerSees = await reviewer.client.from("webhooks").select("id").eq("project_id", B);
  check("reviewer cannot see the brand's webhooks", reviewerSees.data?.length === 0);
  const outsiderSees = await a.client.from("webhooks").select("id").eq("id", hookId);
  check("another brand's user cannot see the webhook", outsiderSees.data?.length === 0);
  const reviewerAdds = await reviewer.client.rpc("create_webhook", { p_project_id: B, p_url: "https://example.com/x", p_events: ["post.published"] });
  check("reviewer cannot add a webhook", Boolean(reviewerAdds.error));
  const outsiderAdds = await a.client.rpc("create_webhook", { p_project_id: B2, p_url: "https://example.com/x", p_events: ["post.published"] });
  check("a non-member cannot add a webhook", Boolean(outsiderAdds.error));
  const httpHook = await b.client.rpc("create_webhook", { p_project_id: B, p_url: "http://example.com/x", p_events: ["post.published"] });
  check("webhooks must be https", Boolean(httpHook.error));
  const credHook = await b.client.rpc("create_webhook", { p_project_id: B, p_url: "https://user:pw@example.com/x", p_events: ["post.published"] });
  check("webhook URLs cannot carry credentials", Boolean(credHook.error));
  const pingHook = await b.client.rpc("create_webhook", { p_project_id: B, p_url: "https://example.com/x", p_events: ["ping"] });
  check("nobody can subscribe to test pings", Boolean(pingHook.error));
  const directHook = await b.client.from("webhooks").insert({ project_id: B, url: "https://example.com/x", events: ["post.published"], secret: `whsec_${"a".repeat(43)}` });
  check("users cannot insert webhooks directly (no chosen secret)", Boolean(directHook.error));
  const urlChange = await b.client.from("webhooks").update({ url: "https://169.254.169.254/latest" }).eq("id", hookId).select();
  check("users cannot change a webhook's URL after the checks", Boolean(urlChange.error) || urlChange.data?.length === 0);
  const pause = await b.client.from("webhooks").update({ active: false }).eq("id", hookId).select("active");
  check("owner can pause a webhook", !pause.error && pause.data?.[0]?.active === false);
  const reviewerResume = await reviewer.client.from("webhooks").update({ active: true }).eq("id", hookId).select();
  check("reviewer cannot switch a webhook", Boolean(reviewerResume.error) || reviewerResume.data?.length === 0);
  await b.client.from("webhooks").update({ active: true }).eq("id", hookId);

  // ---------- outbox triggers ----------
  const item = await b.client.from("content_items").insert({ project_id: B, title: `Webhook ${Date.now()}`, body: "Hello", status: "drafting" }).select("id").single();
  await b.client.from("content_items").update({ status: "in_review" }).eq("id", item.data.id);
  await b.client.from("content_items").update({ status: "approved" }).eq("id", item.data.id);
  await admin.from("content_items").update({ publish_error: "Telegram said: chat not found" }).eq("id", item.data.id);
  await admin.from("content_items").update({ status: "published", published_at: new Date().toISOString(), publish_error: null }).eq("id", item.data.id);
  const comment = await b.client.from("item_comments").insert({ project_id: B, item_id: item.data.id, author_id: b.id, kind: "changes_requested", body: "Shorter intro please" });
  check("owner requests changes with a comment", !comment.error);
  const queued = await b.client.from("webhook_deliveries").select("event, status, data").eq("webhook_id", hookId);
  const kinds = new Set(queued.data?.map((d) => d.event));
  check("review.approved is queued", kinds.has("review.approved"));
  check("post.failed is queued", kinds.has("post.failed"));
  check("post.published is queued", kinds.has("post.published"));
  const changes = queued.data?.find((d) => d.event === "review.changes_requested");
  check("review.changes_requested is queued with the comment", changes?.data?.comment === "Shorter intro please");
  check("queued deliveries start pending", queued.data?.every((d) => d.status === "pending"));
  const published = queued.data?.find((d) => d.event === "post.published");
  check("payload carries the post id, not secrets", published?.data?.post?.id === item.data.id && !JSON.stringify(published?.data).includes("external_id"));

  const week = "2026-12-14";
  const summary = { ran_at: new Date().toISOString(), week, complete: true, ready_for_you: 3, ideas_planned: 4, drafts_written: 3 };
  await admin.from("brand_autopilot").update({ last_summary: summary }).eq("project_id", B);
  await admin.from("brand_autopilot").update({ last_summary: { ...summary, ran_at: new Date(Date.now() + 1000).toISOString() } }).eq("project_id", B);
  const ready = await admin.from("webhook_deliveries").select("data").eq("webhook_id", hookId).eq("event", "autopilot.ready");
  check("autopilot.ready is queued once per week", ready.data?.length === 1 && ready.data[0].data?.ready_for_review === 3);

  const reviewerDeliveries = await reviewer.client.from("webhook_deliveries").select("id").eq("webhook_id", hookId);
  check("reviewer cannot read deliveries", reviewerDeliveries.data?.length === 0);
  const outsiderDeliveries = await a.client.from("webhook_deliveries").select("id").eq("webhook_id", hookId);
  check("another brand's user cannot read deliveries", outsiderDeliveries.data?.length === 0);
  const fakeDelivery = await b.client.from("webhook_deliveries").insert({ webhook_id: hookId, project_id: B, event: "ping", data: {} });
  check("users cannot write deliveries", Boolean(fakeDelivery.error));
  const markDelivered = await b.client.from("webhook_deliveries").update({ status: "delivered" }).eq("webhook_id", hookId).select();
  check("users cannot change delivery status", Boolean(markDelivered.error) || markDelivered.data?.length === 0);
  const userClaim = await b.client.rpc("claim_webhook_deliveries", { p_limit: 10 });
  check("signed-in users cannot claim deliveries", Boolean(userClaim.error));

  await b.client.from("webhooks").update({ active: false }).eq("id", hookId);
  await admin.from("content_items").update({ publish_error: "again" }).eq("id", item.data.id);
  const pausedCount = await admin.from("webhook_deliveries").select("id", { count: "exact", head: true }).eq("webhook_id", hookId).eq("event", "post.failed");
  check("a paused webhook gets no new events", pausedCount.count === 1);

  const reviewerDelete = await reviewer.client.from("webhooks").delete().eq("id", hookId).select();
  check("reviewer cannot delete a webhook", Boolean(reviewerDelete.error) || reviewerDelete.data?.length === 0);
  const del = await b.client.from("webhooks").delete().eq("id", hookId).select("id");
  check("owner deletes the webhook", del.data?.length === 1);
  const gone = await admin.from("webhook_deliveries").select("id", { count: "exact", head: true }).eq("webhook_id", hookId);
  check("deleting a webhook removes its deliveries", gone.count === 0);

  await admin.from("project_members").delete().eq("project_id", B).eq("user_id", reviewer.id);
}
