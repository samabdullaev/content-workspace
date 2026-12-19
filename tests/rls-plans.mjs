// Plans and monthly AI credits, called from rls.test.mjs.
// Migration: supabase/migrations/20261220050000_plans_credits.sql.
// Uses its own throwaway user (c), so the plan and credit changes don't touch a and b.

export async function plansChecks({ admin, anon, signedInUser, check, a, b, projectB }) {
  const B = projectB.data.id; // b owns B, a is a reviewer
  const c = await signedInUser("plans");

  // ---------- plan on the profile ----------
  const mine = await c.client.rpc("my_plan");
  check(
    "a new user is on Creator during the beta",
    !mine.error && mine.data?.plan === "creator" && mine.data.beta_until === "2027-01-31" && mine.data.monthly_credits === 300 && mine.data.credits_used === 0,
  );
  check("my_plan counts brands owned and the Autopilot cadence", mine.data?.brands_owned === 0 && mine.data.max_brands === 3 && mine.data.autopilot_every_days === 14);

  const upgrade = await c.client.from("profiles").update({ plan: "team" }).eq("id", c.id).select("plan");
  check("users cannot change their own plan", Boolean(upgrade.error));
  const extend = await c.client.from("profiles").update({ beta_until: "2030-01-01" }).eq("id", c.id).select("beta_until");
  check("users cannot change their own beta_until", Boolean(extend.error));
  const name = await c.client.from("profiles").update({ full_name: "Plans Tester" }).eq("id", c.id).select("full_name, plan");
  check("users can still edit their name", !name.error && name.data?.[0]?.full_name === "Plans Tester" && name.data[0].plan === "creator");
  const otherPlan = await c.client.from("profiles").update({ plan: "free" }).eq("id", a.id).select();
  check("users cannot change someone else's plan", Boolean(otherPlan.error) || otherPlan.data?.length === 0);
  const anonMyPlan = await anon().rpc("my_plan");
  check("anon cannot call my_plan", Boolean(anonMyPlan.error));

  const plans = await anon().from("plans").select("id, monthly_credits, max_brands, autopilot_every_days").order("sort");
  check(
    "anyone can read the plan table",
    plans.data?.length === 3 &&
      plans.data.map((p) => `${p.id}:${p.monthly_credits}:${p.max_brands}:${p.autopilot_every_days}`).join(",") === "free:30:1:null,creator:300:3:14,team:1200:10:7",
  );
  const editPlan = await c.client.from("plans").update({ monthly_credits: 99999 }).eq("id", "creator").select();
  check("users cannot edit the plan table", Boolean(editPlan.error) || editPlan.data?.length === 0);
  const editWeight = await c.client.from("ai_credit_weights").update({ credits: 0 }).eq("action", "draft_options").select();
  check("users cannot edit credit weights", Boolean(editWeight.error) || editWeight.data?.length === 0);

  // ---------- server-only functions ----------
  const userReserve = await c.client.rpc("reserve_ai_usage", { p_user_id: c.id, p_project_id: B, p_action: "rewrite", p_model: "x", p_daily_limit: 60 });
  check("users cannot reserve AI usage directly", Boolean(userReserve.error));
  const userCharge = await c.client.rpc("charge_autopilot_run", { p_project_id: B, p_charge: true });
  check("users cannot charge an Autopilot run", Boolean(userCharge.error));

  // ---------- brand limit (Free: 1) ----------
  const toFree = await admin.from("profiles").update({ plan: "free" }).eq("id", c.id).select("plan");
  check("server code can change a plan", !toFree.error && toFree.data?.[0]?.plan === "free");
  const first = await c.client.from("projects").insert({ name: "C1", type: "startup", owner_id: c.id }).select("id").single();
  check("Free user creates one brand", !first.error);
  const second = await c.client.from("projects").insert({ name: "C2", type: "startup", owner_id: c.id }).select("id").single();
  check("Free user cannot create a second brand", second.error?.hint === "brand_limit_reached");
  const C = first.data?.id;

  // ---------- Autopilot on Free ----------
  const freeAuto = await c.client.from("brand_autopilot").select("enabled").eq("project_id", C).single();
  check("a Free brand starts with Autopilot off", freeAuto.data?.enabled === false);
  const enable = await c.client.from("brand_autopilot").update({ enabled: true }).eq("project_id", C).select("enabled");
  check("Free user cannot switch Autopilot on", enable.error?.hint === "autopilot_not_in_plan");
  const freeCadence = await c.client.rpc("project_autopilot_every_days", { p_project_id: C });
  check("a Free brand has no Autopilot cadence", !freeCadence.error && freeCadence.data === null);
  const freeRun = await admin.rpc("charge_autopilot_run", { p_project_id: C, p_charge: true });
  check("an Autopilot run on a Free brand is refused", freeRun.error?.hint === "autopilot_not_in_plan");

  // ---------- monthly credits (Free: 30) ----------
  const reserve = (action, dailyLimit = 60) =>
    admin.rpc("reserve_ai_usage", { p_user_id: c.id, p_project_id: C, p_action: action, p_model: "test", p_daily_limit: dailyLimit });
  const research = [];
  for (let i = 0; i < 3; i += 1) research.push(await reserve("market_research"));
  check("market research reserves 8 credits each", research.every((r) => !r.error));
  const web = await reserve("market_research_web");
  check("a 0-credit row still reserves", !web.error);
  const rows = await admin.from("ai_usage").select("action, credits").eq("user_id", c.id);
  check(
    "ai_usage.credits is set at reservation",
    rows.data?.filter((r) => r.action === "market_research").every((r) => r.credits === 8) && rows.data.some((r) => r.action === "market_research_web" && r.credits === 0),
  );
  const tooBig = await reserve("market_research");
  check("an 8-credit action fails with 6 left", tooBig.error?.hint === "out_of_credits" && /needs 8 credits and you have 6 left/.test(tooBig.error.message));
  for (let i = 0; i < 6; i += 1) await reserve("draft_options");
  const after = await c.client.rpc("my_plan");
  check("credits used is the sum of this month's rows", after.data?.credits_used === 30);
  const empty = await reserve("draft_options");
  check("reservation fails past the monthly allowance", empty.error?.hint === "out_of_credits" && /used all 30 AI credits/.test(empty.error.message));
  const unknown = await reserve("some_new_action");
  check("unknown actions cost 1 credit (and are refused when out)", unknown.error?.hint === "out_of_credits");

  const daily = await admin.rpc("reserve_ai_usage", { p_user_id: c.id, p_project_id: C, p_action: "rewrite", p_model: "test", p_daily_limit: 5 });
  check("the daily abuse guard still applies", Boolean(daily.error) && daily.error.message.includes("daily_ai_limit_reached"));

  // ---------- Creator: more credits, brands, Autopilot charging ----------
  await admin.from("profiles").update({ plan: "creator" }).eq("id", c.id);
  const more = await reserve("draft_options");
  check("upgrading raises the allowance at once", !more.error);
  const c2 = await c.client.from("projects").insert({ name: "C2", type: "startup", owner_id: c.id }).select("id").single();
  const c3 = await c.client.from("projects").insert({ name: "C3", type: "startup", owner_id: c.id }).select("id").single();
  check("Creator user creates up to 3 brands", !c2.error && !c3.error);
  const c4 = await c.client.from("projects").insert({ name: "C4", type: "startup", owner_id: c.id }).select("id").single();
  check("Creator user cannot create a 4th brand", c4.error?.hint === "brand_limit_reached");
  const shared = await c.client.rpc("my_plan");
  check("brands shared with you don't count toward your limit", shared.data?.brands_owned === 3);

  const cadence = await admin.rpc("charge_autopilot_run", { p_project_id: C, p_charge: false });
  check("a continuing run reads the cadence without charging", cadence.data === 14);
  const charged = await admin.rpc("charge_autopilot_run", { p_project_id: C, p_charge: true });
  const runRow = await admin.from("ai_usage").select("credits, user_id").eq("project_id", C).eq("action", "autopilot");
  check("an Autopilot run charges 6 credits to the brand owner", charged.data === 14 && runRow.data?.length === 1 && runRow.data[0].credits === 6 && runRow.data[0].user_id === c.id);

  // Leave 3 credits this month (a run needs 6), then a run is refused.
  const used = (await c.client.rpc("my_plan")).data?.credits_used ?? 0;
  await admin.from("ai_usage").insert({ user_id: c.id, project_id: C, action: "test_fill", model: "test", credits: 300 - used - 3 });
  const broke = await admin.rpc("charge_autopilot_run", { p_project_id: C, p_charge: true });
  check("an Autopilot run is refused when the owner is out of credits", broke.error?.hint === "out_of_credits" && /Out of credits/.test(broke.error.message));

  // ---------- isolation ----------
  const peekUsage = await a.client.from("ai_usage").select("id").eq("user_id", c.id);
  check("users cannot read someone else's AI usage", !peekUsage.error && peekUsage.data?.length === 0);
  const ownUsage = await c.client.from("ai_usage").select("id").eq("user_id", c.id);
  check("users read their own AI usage", (ownUsage.data?.length ?? 0) > 0);
  const strangerCadence = await b.client.rpc("project_autopilot_every_days", { p_project_id: C });
  check("non-members don't learn a brand's plan", !strangerCadence.error && strangerCadence.data === null);
  const bPlan = await b.client.rpc("my_plan");
  check("my_plan returns only your own credits", bPlan.data?.credits_used !== 300 && bPlan.data?.plan === "creator");

  // ai_usage rows outlive the user (user_id set null on delete): remove them now.
  await admin.from("ai_usage").delete().eq("user_id", c.id);
}
