// Autopilot checks (brand_autopilot, market_signals, system budget, Run now), called from rls.test.mjs.
// Migration: supabase/migrations/20261219220100_autopilot.sql.

function mondayOf(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() + (day === 0 ? -6 : 1 - day));
  return d.toISOString().slice(0, 10);
}

export async function autopilotChecks({ admin, anon, signedInUser, check, a, b, projectA, projectB }) {
  const A = projectA.data.id; // a is the owner
  const B = projectB.data.id; // b is the owner, a is a reviewer (set earlier in rls.test.mjs)
  const editor = await signedInUser("autopilot-editor");
  await admin.from("project_members").insert({ project_id: B, user_id: editor.id, role: "editor" });

  // ---------- brand_autopilot ----------
  const own = await a.client.from("brand_autopilot").select("enabled, weekly_budget_actions").eq("project_id", A);
  check("a new brand gets Autopilot on with the default budget", own.data?.length === 1 && own.data[0].enabled === true && own.data[0].weekly_budget_actions === 12);
  const peek = await b.client.from("brand_autopilot").select("project_id").eq("project_id", A);
  check("B cannot see A's Autopilot settings", peek.data?.length === 0);
  const anonPeek = await anon().from("brand_autopilot").select("project_id");
  check("anon cannot read Autopilot settings", anonPeek.data?.length === 0 || Boolean(anonPeek.error));

  const ownerOff = await a.client.from("brand_autopilot").update({ enabled: false, weekly_budget_actions: 6 }).eq("project_id", A).select("enabled, weekly_budget_actions");
  check("owner turns Autopilot off and sets the budget", !ownerOff.error && ownerOff.data?.[0]?.enabled === false && ownerOff.data[0].weekly_budget_actions === 6);
  const editorSet = await editor.client.from("brand_autopilot").update({ enabled: false }).eq("project_id", B).select("enabled");
  check("editor can switch Autopilot", !editorSet.error && editorSet.data?.[0]?.enabled === false);
  const reviewerSet = await a.client.from("brand_autopilot").update({ enabled: true }).eq("project_id", B).select("enabled");
  check("reviewer cannot switch Autopilot", Boolean(reviewerSet.error) || reviewerSet.data?.length === 0);
  const reviewerReads = await a.client.from("brand_autopilot").select("enabled").eq("project_id", B);
  check("reviewer can read Autopilot settings", reviewerReads.data?.length === 1);
  const crossSet = await b.client.from("brand_autopilot").update({ enabled: true }).eq("project_id", A).select("enabled");
  check("B cannot switch A's Autopilot", Boolean(crossSet.error) || crossSet.data?.length === 0);

  for (const [column, value] of Object.entries({
    next_run_at: new Date().toISOString(),
    last_summary: { ideas_planned: 999 },
    running_since: null,
    last_review_at: new Date().toISOString(),
    run_requested_at: null,
  })) {
    const set = await a.client.from("brand_autopilot").update({ [column]: value }).eq("project_id", A);
    check(`owner cannot write brand_autopilot.${column} (server only)`, Boolean(set.error));
  }
  const tooBig = await a.client.from("brand_autopilot").update({ weekly_budget_actions: 41 }).eq("project_id", A);
  check("weekly budget is capped at 40", Boolean(tooBig.error));
  const plant = await b.client.from("brand_autopilot").insert({ project_id: B });
  check("users cannot insert Autopilot rows", Boolean(plant.error));
  const wipe = await a.client.from("brand_autopilot").delete().eq("project_id", A).select();
  check("users cannot delete Autopilot rows", Boolean(wipe.error) || wipe.data?.length === 0);

  // ---------- Run now ----------
  const reviewerRun = await a.client.rpc("request_autopilot_run", { p_project_id: B });
  check("reviewer cannot start an Autopilot run", Boolean(reviewerRun.error));
  const crossRun = await b.client.rpc("request_autopilot_run", { p_project_id: A });
  check("B cannot start A's Autopilot", Boolean(crossRun.error));
  const anonRun = await anon().rpc("request_autopilot_run", { p_project_id: A });
  check("anon cannot start Autopilot", Boolean(anonRun.error));
  const offRun = await a.client.rpc("request_autopilot_run", { p_project_id: A });
  check("Run now refuses while Autopilot is off", offRun.data === "disabled");
  await a.client.from("brand_autopilot").update({ enabled: true }).eq("project_id", A);
  const run = await a.client.rpc("request_autopilot_run", { p_project_id: A });
  check("owner starts a run", run.data === "queued");
  const again = await a.client.rpc("request_autopilot_run", { p_project_id: A });
  check("Run now works at most once an hour", again.data === "too_soon");

  // ---------- market_signals ----------
  const week = mondayOf(new Date());
  const userSignal = await b.client.from("market_signals").insert({ project_id: B, week, items: [] });
  check("users cannot write market signals (server only)", Boolean(userSignal.error));
  const signalB = await admin.from("market_signals").insert({ project_id: B, week, items: [{ title: "x" }] }).select("id").single();
  check("server code writes this week's signals", !signalB.error);
  const reviewerSignals = await a.client.from("market_signals").select("id").eq("project_id", B);
  check("reviewer can read this week's opportunities", reviewerSignals.data?.length === 1);
  const peekSignals = await editor.client.from("market_signals").select("id").eq("project_id", A);
  check("a member of another brand cannot read its opportunities", peekSignals.data?.length === 0);
  const rewrite = await b.client.from("market_signals").update({ items: [] }).eq("id", signalB.data?.id).select();
  check("users cannot rewrite market signals", Boolean(rewrite.error) || rewrite.data?.length === 0);
  const notMonday = await admin.from("market_signals").insert({ project_id: A, week: "2026-12-15", items: [] });
  check("a signals week must start on Monday", Boolean(notMonday.error));
  const twice = await admin.from("market_signals").insert({ project_id: B, week, items: [] });
  check("one signals row per brand and week", Boolean(twice.error));
  const anonSignals = await anon().from("market_signals").select("id");
  check("anon cannot read market signals", anonSignals.data?.length === 0 || Boolean(anonSignals.error));

  // ---------- system budget ----------
  const userReserve = await a.client.rpc("reserve_autopilot_usage", { p_project_id: A, p_action: "autopilot_test", p_model: "x", p_weekly_limit: 99, p_global_daily_limit: 99999 });
  check("users cannot spend the Autopilot budget", Boolean(userReserve.error));
  const wrongName = await admin.rpc("reserve_autopilot_usage", { p_project_id: A, p_action: "draft_options", p_model: "x", p_weekly_limit: 99, p_global_daily_limit: 99999 });
  check("Autopilot usage must be named autopilot_*", Boolean(wrongName.error));
  const first = await admin.rpc("reserve_autopilot_usage", { p_project_id: A, p_action: "autopilot_test", p_model: "x", p_weekly_limit: 1, p_global_daily_limit: 99999 });
  const row = first.data ? await admin.from("ai_usage").select("user_id").eq("id", first.data).single() : null;
  check("Autopilot usage has no user (never counts toward a user's 60)", !first.error && row?.data?.user_id === null);
  const second = await admin.rpc("reserve_autopilot_usage", { p_project_id: A, p_action: "autopilot_test", p_model: "x", p_weekly_limit: 1, p_global_daily_limit: 99999 });
  check("the weekly budget stops the next action", Boolean(second.error) && second.error.message.includes("autopilot_budget_reached"));
  if (first.data) await admin.from("ai_usage").delete().eq("id", first.data);

  const userNotify = await b.client.rpc("enqueue_autopilot_notifications", { p_project_id: B, p_week: week, p_ready: 3 });
  check("users cannot queue Autopilot messages", Boolean(userNotify.error));
}
