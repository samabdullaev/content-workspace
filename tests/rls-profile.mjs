// "Tell us about you" answers (profiles), brand industry (projects) and the admin traction function.
// Called from rls.test.mjs. Migration: supabase/migrations/20261219231500_onboarding_profile_industry.sql.

export async function profileChecks({ anon, check, a, b, projectA, projectB }) {
  // a is a reviewer in B (set earlier in rls.test.mjs); b owns B.
  const A = projectA.data.id;
  const B = projectB.data.id;

  // ---------- profiles: own row only ----------
  const fresh = await a.client.from("profiles").select("role, goal, referral_source, onboarded_at").eq("id", a.id).single();
  check("a new profile starts with no answers and not onboarded", !fresh.error && fresh.data.onboarded_at === null && fresh.data.role === null);

  const now = new Date().toISOString();
  const own = await a.client
    .from("profiles")
    .update({ role: "founder", goal: "post_regularly", referral_source: "telegram", onboarded_at: now })
    .eq("id", a.id)
    .select("role, goal, referral_source, onboarded_at");
  check(
    "user saves their own answers",
    own.data?.length === 1 && own.data[0].role === "founder" && own.data[0].referral_source === "telegram" && own.data[0].onboarded_at !== null,
  );

  const skipB = await b.client.from("profiles").update({ onboarded_at: now }).eq("id", b.id).select("role, onboarded_at");
  check("skipping sets onboarded_at with no answers", skipB.data?.length === 1 && skipB.data[0].role === null && skipB.data[0].onboarded_at !== null);

  const tamper = await a.client.from("profiles").update({ role: "agency", referral_source: "google" }).eq("id", b.id).select();
  check("A cannot update B's profile answers", !tamper.error && tamper.data?.length === 0);
  const tamperOnboarded = await a.client.from("profiles").update({ onboarded_at: null }).eq("id", b.id).select();
  check("A cannot reset B's onboarded_at", !tamperOnboarded.error && tamperOnboarded.data?.length === 0);
  const bStill = await b.client.from("profiles").select("role, referral_source, onboarded_at").eq("id", b.id).single();
  check("B's profile is unchanged after A's attempts", bStill.data?.role === null && bStill.data?.referral_source === null && bStill.data?.onboarded_at !== null);

  const anonUpdate = await anon().from("profiles").update({ role: "agency" }).eq("id", a.id).select();
  check("anon cannot update profiles", Boolean(anonUpdate.error) || anonUpdate.data?.length === 0);

  // ---------- check constraints ----------
  const badRole = await a.client.from("profiles").update({ role: "ceo" }).eq("id", a.id);
  check("an unknown role is rejected", badRole.error?.code === "23514");
  const badGoal = await a.client.from("profiles").update({ goal: "get rich" }).eq("id", a.id);
  check("an unknown goal is rejected", badGoal.error?.code === "23514");
  const badSource = await a.client.from("profiles").update({ referral_source: "tiktok" }).eq("id", a.id);
  check("an unknown referral source is rejected", badSource.error?.code === "23514");
  const emptySource = await a.client.from("profiles").update({ referral_source: "" }).eq("id", a.id);
  check("an empty-string referral source is rejected (use null)", emptySource.error?.code === "23514");
  const aAfter = await a.client.from("profiles").select("role, goal, referral_source").eq("id", a.id).single();
  check("rejected updates leave the saved answers intact", aAfter.data?.role === "founder" && aAfter.data?.goal === "post_regularly");

  // ---------- projects.industry ----------
  const setIndustry = await a.client.from("projects").update({ industry: "education" }).eq("id", A).select("industry");
  check("owner sets the brand industry", setIndustry.data?.[0]?.industry === "education");
  const badIndustry = await a.client.from("projects").update({ industry: "crypto" }).eq("id", A);
  check("an unknown industry is rejected", badIndustry.error?.code === "23514");
  const clearIndustry = await a.client.from("projects").update({ industry: null }).eq("id", A).select("industry");
  check("industry can be cleared", clearIndustry.data?.[0]?.industry === null);
  const reviewerIndustry = await a.client.from("projects").update({ industry: "finance" }).eq("id", B).select();
  check("reviewer cannot change a brand's industry", !reviewerIndustry.error && reviewerIndustry.data?.length === 0);
  const withIndustry = await b.client.from("projects").insert({ name: "B2", type: "startup", owner_id: b.id, industry: "food_beverage" }).select("industry").single();
  check("a brand can be created with an industry", withIndustry.data?.industry === "food_beverage");
  const badInsert = await b.client.from("projects").insert({ name: "B3", type: "startup", owner_id: b.id, industry: "Food & beverage" });
  check("a label instead of a value is rejected on insert", badInsert.error?.code === "23514");

  // ---------- admin_traction: server only ----------
  const userTraction = await a.client.rpc("admin_traction");
  check("users cannot call admin_traction", Boolean(userTraction.error));
  const anonTraction = await anon().rpc("admin_traction");
  check("anon cannot call admin_traction", Boolean(anonTraction.error));
}
