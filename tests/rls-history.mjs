// History import checks (history_runs, history_imports, imported_posts), called from rls.test.mjs.
// Migration: supabase/migrations/20261219213000_history_import.sql. Writes are server-only (admin client).

export async function historyChecks({ admin, anon, check, a, b, projectA, projectB, channelA }) {
  // a owns A; a is a reviewer in B (set earlier in rls.test.mjs); b owns B.
  const A = projectA.data.id;
  const B = projectB.data.id;

  // ---------- server writes, members read ----------
  const runA = await admin.from("history_runs").insert({ project_id: A, created_by: a.id, status: "running" }).select("id").single();
  check("server code creates a history run", !runA.error);
  const importA = await admin
    .from("history_imports")
    .insert({ run_id: runA.data.id, project_id: A, channel_id: channelA.data.id, platform: "telegram", account: "@demo", status: "running", posts_found: 40 })
    .select("id")
    .single();
  check("server code records an account import", !importA.error);
  const postA = await admin
    .from("imported_posts")
    .insert({ project_id: A, channel_id: channelA.data.id, platform: "telegram", external_id: "demo/1", text: "Hello", views: 120, source: "import" })
    .select("id")
    .single();
  check("server code stores an imported post", !postA.error);

  const ownerReads = await a.client.from("imported_posts").select("id, views").eq("id", postA.data.id);
  check("owner reads their imported posts", ownerReads.data?.length === 1 && ownerReads.data[0].views === 120);
  const ownerReadsRun = await a.client.from("history_imports").select("posts_found").eq("id", importA.data.id);
  check("owner reads import progress", ownerReadsRun.data?.[0]?.posts_found === 40);

  // ---------- no user writes, even for owners ----------
  const ownerInsertsPost = await a.client.from("imported_posts").insert({ project_id: A, platform: "telegram", external_id: "demo/2", text: "x", source: "import" });
  check("owners cannot write imported posts directly (server only)", Boolean(ownerInsertsPost.error));
  const ownerEditsViews = await a.client.from("imported_posts").update({ views: 999999 }).eq("id", postA.data.id).select();
  check("owners cannot inflate imported view counts", Boolean(ownerEditsViews.error) || ownerEditsViews.data?.length === 0);
  const ownerDeletesPost = await a.client.from("imported_posts").delete().eq("id", postA.data.id).select();
  check("owners cannot delete imported posts directly", Boolean(ownerDeletesPost.error) || ownerDeletesPost.data?.length === 0);
  const ownerInsertsRun = await a.client.from("history_runs").insert({ project_id: A, status: "done", insights: { findings: [] } });
  check("owners cannot fake a finished history run", Boolean(ownerInsertsRun.error));
  const ownerEditsRun = await a.client.from("history_runs").update({ status: "done" }).eq("id", runA.data.id).select();
  check("owners cannot change a run's status", Boolean(ownerEditsRun.error) || ownerEditsRun.data?.length === 0);
  const ownerEditsImport = await a.client.from("history_imports").update({ posts_found: 9999 }).eq("id", importA.data.id).select();
  check("owners cannot change import progress", Boolean(ownerEditsImport.error) || ownerEditsImport.data?.length === 0);

  // ---------- isolation ----------
  const bPeeksPost = await b.client.from("imported_posts").select("id").eq("id", postA.data.id);
  check("B cannot read A's imported posts", bPeeksPost.data?.length === 0);
  const bPeeksRun = await b.client.from("history_runs").select("id").eq("id", runA.data.id);
  check("B cannot read A's history runs", bPeeksRun.data?.length === 0);
  const bPeeksImport = await b.client.from("history_imports").select("id").eq("id", importA.data.id);
  check("B cannot read A's import progress", bPeeksImport.data?.length === 0);
  const anonPosts = await anon().from("imported_posts").select("id");
  check("anon cannot read imported posts", anonPosts.data?.length === 0 || Boolean(anonPosts.error));
  const anonRuns = await anon().from("history_runs").select("id");
  check("anon cannot read history runs", anonRuns.data?.length === 0 || Boolean(anonRuns.error));

  // ---------- reviewer reads, can't write ----------
  const postB = await admin.from("imported_posts").insert({ project_id: B, platform: "youtube", external_id: "abcdefghijk", text: "Video", source: "import" }).select("id").single();
  const reviewerReads = await a.client.from("imported_posts").select("id").eq("id", postB.data.id);
  check("reviewer can read the brand's imported posts", reviewerReads.data?.length === 1);
  const reviewerWrites = await a.client.from("imported_posts").insert({ project_id: B, platform: "x", external_id: "paste:1", text: "x", source: "paste" });
  check("reviewer cannot add imported posts", Boolean(reviewerWrites.error));

  // ---------- constraints (even for server code) ----------
  const dup = await admin.from("imported_posts").insert({ project_id: A, platform: "telegram", external_id: "demo/1", text: "again", source: "import" });
  check("the same post can't be stored twice per brand", Boolean(dup.error));
  const badSource = await admin.from("imported_posts").insert({ project_id: A, platform: "telegram", external_id: "demo/3", text: "x", source: "scraped" });
  check("imported post source must be import, paste or web_summary", Boolean(badSource.error));
  const badPlatform = await admin.from("imported_posts").insert({ project_id: A, platform: "tiktok", external_id: "1", text: "x", source: "import" });
  check("imported post platform must be a known one", Boolean(badPlatform.error));
  const negativeViews = await admin.from("imported_posts").insert({ project_id: A, platform: "telegram", external_id: "demo/4", text: "x", views: -1, source: "import" });
  check("view counts can't be negative", Boolean(negativeViews.error));
  const crossChannel = await admin.from("imported_posts").insert({ project_id: B, channel_id: channelA.data.id, platform: "telegram", external_id: "demo/5", text: "x", source: "import" });
  check("an imported post can't point at another brand's channel", Boolean(crossChannel.error));
  const badInsights = await admin.from("history_runs").insert({ project_id: A, status: "done", insights: ["not", "an", "object"] });
  check("run insights must be an object", Boolean(badInsights.error));
  const badStatus = await admin.from("history_runs").insert({ project_id: A, status: "hacked" });
  check("run status must be a known one", Boolean(badStatus.error));

  // ---------- history rules ----------
  const historyRule = await admin.from("brand_rules").insert({ project_id: A, kind: "style", text: "Short posts", source: "history", status: "proposed", evidence: "median 693 views" }).select("id").single();
  check("rules can come from history (rule_source 'history')", !historyRule.error);
  const ownerAccepts = await a.client.from("brand_rules").update({ status: "active" }).eq("id", historyRule.data.id).select("status");
  check("owner can accept a history rule", ownerAccepts.data?.[0]?.status === "active");
}
