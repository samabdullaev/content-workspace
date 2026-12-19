// Starred signatures (assets.auto_append) and repeat kinds (recurrences.every), called from rls.test.mjs.
// Migration: supabase/migrations/20261220001000_signatures_repeat_every.sql.

export async function composerChecks({ check, a, b, projectA, projectB }) {
  const A = projectA.data.id;
  const B = projectB.data.id;
  const stamp = Date.now();

  // ---------- signatures: at most one starred snippet per scope ----------
  const channel = await a.client.from("channels").insert({ project_id: A, platform: "linkedin", name: `Sig LI ${stamp}` }).select("id").single();
  check("A creates a channel for the signature checks", !channel.error);
  const snippet = (name, extra = {}) =>
    a.client.from("assets").insert({ project_id: A, kind: "snippet", name, text_value: `— ${name}`, ...extra }).select("id, auto_append").single();

  const brandWide = await snippet(`Footer ${stamp}`, { auto_append: true });
  check("editor stars a brand-wide signature", !brandWide.error && brandWide.data.auto_append === true);
  const second = await snippet(`Footer 2 ${stamp}`, { auto_append: true });
  check("a second brand-wide signature is rejected (one per scope)", second.error?.code === "23505");
  const perChannel = await snippet(`LI footer ${stamp}`, { auto_append: true, channel_id: channel.data.id });
  check("a channel can have its own signature next to the brand-wide one", !perChannel.error);
  const unstarred = await snippet(`Plain ${stamp}`);
  check("snippets start unstarred", !unstarred.error && unstarred.data.auto_append === false);
  const glossary = await a.client.from("assets").insert({ project_id: A, kind: "glossary", name: `Term ${stamp}`, text_value: "", auto_append: true });
  check("only snippets can be signatures", Boolean(glossary.error));

  const foreignStar = await b.client.from("assets").update({ auto_append: false }).eq("id", brandWide.data.id).select();
  check("another brand cannot unstar A's signature", foreignStar.data?.length === 0 || Boolean(foreignStar.error));
  const peek = await b.client.from("assets").select("id").eq("project_id", A).eq("auto_append", true);
  check("another brand cannot read A's signatures", peek.data?.length === 0);

  // Deleting the channel moves its snippets to brand-wide; the clash unstars it instead of blocking the delete.
  const dropChannel = await a.client.from("channels").delete().eq("id", channel.data.id).select("id");
  check("deleting a channel with a starred signature still works", !dropChannel.error && dropChannel.data?.length === 1);
  const moved = await a.client.from("assets").select("channel_id, auto_append").eq("id", perChannel.data?.id).single();
  check("its signature becomes brand-wide and loses the star", !moved.error && moved.data.channel_id === null && moved.data.auto_append === false);
  const kept = await a.client.from("assets").select("auto_append").eq("id", brandWide.data.id).single();
  check("the existing brand-wide signature keeps its star", kept.data?.auto_append === true);

  // ---------- repeat kinds ----------
  const rule = (fields) => a.client.from("recurrences").insert({ project_id: A, starts_on: "2027-01-01", ...fields }).select("every, weekdays").single();
  const daily = await rule({ every: "day", weekdays: null, weeks: 2 });
  check("a daily rule has no weekdays", !daily.error && daily.data.every === "day" && daily.data.weekdays === null);
  const dailyDays = await rule({ every: "day", weekdays: [1], weeks: 2 });
  check("a daily rule with weekdays is rejected", Boolean(dailyDays.error));
  const weeklyNoDays = await rule({ every: "week", weekdays: null, weeks: 4 });
  check("a weekly rule needs weekdays", Boolean(weeklyNoDays.error));
  const legacy = await rule({ weekdays: [5], weeks: 4 });
  check("a rule without `every` is weekly (existing rows and callers)", !legacy.error && legacy.data.every === "week");
  const biweekly = await rule({ every: "two_weeks", weekdays: [1, 5], weeks: 8 });
  check("an every-2-weeks rule keeps its weekdays", !biweekly.error);
  const monthly = await rule({ every: "thirty_days", weekdays: null, weeks: 52 });
  check("a 30-day rule can plan a year ahead", !monthly.error);
  const monthlyTooLong = await rule({ every: "thirty_days", weekdays: null, weeks: 53 });
  check("a 30-day rule stops at a year", Boolean(monthlyTooLong.error));
  const weeklyTooLong = await rule({ every: "two_weeks", weekdays: [1], weeks: 13 });
  check("weekly kinds still stop at 12 weeks", Boolean(weeklyTooLong.error));
  const plantDaily = await b.client.from("recurrences").insert({ project_id: A, every: "day", weekdays: null, weeks: 1, starts_on: "2027-01-01" });
  check("another brand cannot add a daily rule to A", Boolean(plantDaily.error));

  // ---------- write-once post: a version per channel ----------
  const parent = await a.client.from("content_items").insert({ project_id: A, title: `Composer ${stamp}`, body: "Hi", status: "drafting" }).select("id").single();
  const tg = await a.client.from("channels").insert({ project_id: A, platform: "telegram", name: `Composer TG ${stamp}` }).select("id").single();
  const child = await a.client
    .from("content_items")
    .insert({ project_id: A, parent_id: parent.data?.id, channel_id: tg.data?.id, title: `Composer ${stamp}`, body: "Salom", status: "drafting" })
    .select("id")
    .single();
  check("editor saves a channel version under the post", !parent.error && !tg.error && !child.error);
  const foreignChild = await b.client.from("content_items").insert({ project_id: B, parent_id: parent.data?.id, title: "x" });
  check("another brand cannot attach a version to A's post", Boolean(foreignChild.error));
}
