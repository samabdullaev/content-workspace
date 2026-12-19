// Integration test for row-level security against the linked Supabase project.
// Creates two throwaway users, checks isolation and role limits, then deletes everything it made.
// Run: npm run test:rls  (needs .env.local with the Supabase URL, publishable and secret keys)
import { createClient } from "@supabase/supabase-js";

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
