// In-app notifications (read_at) and recurring posts (recurrences), called from rls.test.mjs.
// Migrations: supabase/migrations/20261219233000_notifications_inbox.sql, 20261219233500_recurrences.sql.

export async function inboxChecks({ admin, anon, signedInUser, check, a, b, projectA, projectB }) {
  // a owns A (Telegram-linked earlier); b owns B (linked). a is no longer a member of B by now.
  const A = projectA.data.id;
  const B = projectB.data.id;

  // ---------- notifications for members without Telegram ----------
  const c = await signedInUser("c"); // never links Telegram
  await admin.from("project_members").insert({ project_id: B, user_id: c.id, role: "reviewer" });
  const item = await b.client.from("content_items").insert({ project_id: B, title: `Inbox ${Date.now()}`, status: "drafting" }).select("id").single();
  check("B creates a post for the inbox checks", !item.error);
  await b.client.from("content_items").update({ status: "in_review" }).eq("id", item.data.id);
  const cNotes = await c.client.from("notifications").select("id, kind, read_at").eq("item_id", item.data.id);
  check("a member without Telegram still gets the in-app notification", cNotes.data?.length === 1 && cNotes.data[0].kind === "review_requested");
  check("a new notification starts unread", cNotes.data?.[0]?.read_at === null);

  // B is told when c approves.
  await c.client.from("content_items").update({ status: "approved" }).eq("id", item.data.id);
  const bNote = await admin.from("notifications").select("id, read_at").eq("user_id", b.id).eq("item_id", item.data.id).eq("kind", "approved").single();
  check("owner gets an approved notification", !bNote.error && bNote.data.read_at === null);

  // ---------- read_at: only through mark_notifications_read, only your own rows ----------
  const cNoteId = cNotes.data?.[0]?.id;
  const directRead = await c.client.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", cNoteId).select();
  check("users cannot update notifications directly, even read_at", Boolean(directRead.error) || directRead.data?.length === 0);
  const directPayload = await c.client.from("notifications").update({ payload: { hacked: true }, sent_at: new Date().toISOString() }).eq("id", cNoteId).select();
  check("users cannot change other notification columns", Boolean(directPayload.error) || directPayload.data?.length === 0);
  const deleteOwn = await c.client.from("notifications").delete().eq("id", cNoteId).select();
  check("users cannot delete notifications", Boolean(deleteOwn.error) || deleteOwn.data?.length === 0);

  const markOthers = await c.client.rpc("mark_notifications_read", { p_ids: [bNote.data.id] });
  check("marking someone else's notification changes nothing", !markOthers.error && markOthers.data === 0);
  const bStill = await admin.from("notifications").select("read_at").eq("id", bNote.data.id).single();
  check("B's notification is still unread after c's attempt", bStill.data?.read_at === null);

  const markOne = await c.client.rpc("mark_notifications_read", { p_ids: [cNoteId] });
  check("user marks one of their notifications read", !markOne.error && markOne.data === 1);
  const markAgain = await c.client.rpc("mark_notifications_read", { p_ids: [cNoteId] });
  check("marking an already-read notification is a no-op", !markAgain.error && markAgain.data === 0);

  const bUnreadBefore = await admin.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", b.id).is("read_at", null);
  const markAll = await a.client.rpc("mark_notifications_read", {});
  check("user marks all of their notifications read", !markAll.error && markAll.data >= 1);
  const aUnread = await admin.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", a.id).is("read_at", null);
  check("none of A's notifications are unread after Mark all", aUnread.count === 0);
  const bUnreadAfter = await admin.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", b.id).is("read_at", null);
  check("A's Mark all leaves B's notifications alone", bUnreadAfter.count === bUnreadBefore.count && bUnreadAfter.count >= 1);
  const aRow = await admin.from("notifications").select("payload, sent_at, error, kind").eq("user_id", a.id).limit(1).single();
  check("Mark all only sets read_at (payload untouched)", !aRow.error && aRow.data.payload && typeof aRow.data.payload === "object");

  const anonMark = await anon().rpc("mark_notifications_read", {});
  check("anon cannot mark notifications read", Boolean(anonMark.error));

  // ---------- recurrences ----------
  const ruleA = await a.client.from("recurrences").insert({ project_id: A, weekdays: [5], weeks: 4, starts_on: "2027-01-01" }).select("id, created_by").single();
  check("owner creates a repeat rule", !ruleA.error);
  check("the rule is attributed to its creator", ruleA.data?.created_by === a.id);
  const forged = await a.client.from("recurrences").insert({ project_id: A, weekdays: [1], weeks: 4, starts_on: "2027-01-01", created_by: b.id }).select("created_by").single();
  check("created_by can't be forged", !forged.error && forged.data.created_by === a.id);
  await admin.from("recurrences").delete().eq("id", forged.data?.id ?? "00000000-0000-0000-0000-000000000000");

  const peekRule = await b.client.from("recurrences").select("id").eq("id", ruleA.data.id);
  check("B cannot see A's repeat rule", peekRule.data?.length === 0);
  const plantRule = await b.client.from("recurrences").insert({ project_id: A, weekdays: [5], weeks: 4, starts_on: "2027-01-01" });
  check("B cannot add a repeat rule to A's brand", Boolean(plantRule.error));
  const deleteRule = await b.client.from("recurrences").delete().eq("id", ruleA.data.id).select();
  check("B cannot delete A's repeat rule", deleteRule.data?.length === 0);
  const editRule = await a.client.from("recurrences").update({ weeks: 12 }).eq("id", ruleA.data.id).select();
  check("repeat rules can't be edited (replace instead)", Boolean(editRule.error) || editRule.data?.length === 0);

  const badDay = await a.client.from("recurrences").insert({ project_id: A, weekdays: [7], weeks: 4, starts_on: "2027-01-01" });
  check("repeat weekdays must be 0-6", Boolean(badDay.error));
  const noDays = await a.client.from("recurrences").insert({ project_id: A, weekdays: [], weeks: 4, starts_on: "2027-01-01" });
  check("a repeat needs at least one weekday", Boolean(noDays.error));
  const tooLong = await a.client.from("recurrences").insert({ project_id: A, weekdays: [5], weeks: 13, starts_on: "2027-01-01" });
  check("a repeat is at most 12 weeks", Boolean(tooLong.error));

  const linked = await a.client
    .from("content_items")
    .insert({ project_id: A, title: "Friday digest", planned_for: "2027-01-01", recurrence_id: ruleA.data.id })
    .select("id")
    .single();
  check("owner links a post to their repeat rule", !linked.error);
  const crossLink = await b.client.from("content_items").insert({ project_id: B, title: "x", recurrence_id: ruleA.data.id });
  check("B cannot link its post to A's repeat rule", Boolean(crossLink.error));

  const ruleB = await b.client.from("recurrences").insert({ project_id: B, weekdays: [1, 3], weeks: 8, starts_on: "2027-01-04" }).select("id").single();
  check("B creates its own repeat rule", !ruleB.error);
  const reviewerReads = await c.client.from("recurrences").select("id").eq("id", ruleB.data.id);
  check("reviewer can see the brand's repeat rules", reviewerReads.data?.length === 1);
  const reviewerCreates = await c.client.from("recurrences").insert({ project_id: B, weekdays: [2], weeks: 4, starts_on: "2027-01-05" });
  check("reviewer cannot create a repeat rule", Boolean(reviewerCreates.error));
  const reviewerStops = await c.client.from("recurrences").delete().eq("id", ruleB.data.id).select();
  check("reviewer cannot stop a repeat", reviewerStops.data?.length === 0);

  const stop = await a.client.from("recurrences").delete().eq("id", ruleA.data.id).select("id");
  check("owner stops their repeat rule", stop.data?.length === 1);
  const kept = await admin.from("content_items").select("recurrence_id").eq("id", linked.data.id).single();
  check("stopping keeps the post and clears its link", !kept.error && kept.data.recurrence_id === null);

  const anonRules = await anon().from("recurrences").select("id");
  check("anon cannot read repeat rules", anonRules.data?.length === 0 || Boolean(anonRules.error));
}
