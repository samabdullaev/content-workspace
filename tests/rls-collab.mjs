// Collaboration checks (invites, review links, comments, activity log), called from rls.test.mjs.
// Migration: supabase/migrations/20261219170000_collaboration.sql.
import { createHash, randomBytes, randomUUID } from "node:crypto";

const sha256 = (token) => createHash("sha256").update(token, "utf8").digest("hex");
const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

export async function collabChecks({ admin, anon, signedInUser, check, a, b, projectA, projectB, itemA }) {
  const c = await signedInUser("collab-c");
  const d = await signedInUser("collab-d");
  const outsider = await signedInUser("collab-e");
  const P = projectB.data.id; // a is a reviewer here (set earlier in rls.test.mjs), b is the owner

  // ---------- invites ----------
  const inv = await b.client.rpc("create_project_invite", { p_project_id: P, p_role: "reviewer", p_days: 7 });
  check("owner creates an invite and gets a 43-char token", !inv.error && /^[A-Za-z0-9_-]{43}$/.test(inv.data ?? ""));
  const token = inv.data;

  const reviewerInvite = await a.client.rpc("create_project_invite", { p_project_id: P, p_role: "editor", p_days: 7 });
  check("reviewer cannot create invites", Boolean(reviewerInvite.error));
  const crossInvite = await c.client.rpc("create_project_invite", { p_project_id: P, p_role: "editor", p_days: 7 });
  check("non-member cannot create invites for another brand", Boolean(crossInvite.error));
  const ownerInvite = await b.client.rpc("create_project_invite", { p_project_id: P, p_role: "owner", p_days: 7 });
  check("invites can't grant the owner role", Boolean(ownerInvite.error));
  const longInvite = await b.client.rpc("create_project_invite", { p_project_id: P, p_role: "editor", p_days: 15 });
  check("invites can't last more than 14 days", Boolean(longInvite.error));
  const anonInvite = await anon().rpc("create_project_invite", { p_project_id: P, p_role: "editor", p_days: 7 });
  check("anon cannot create invites", Boolean(anonInvite.error));
  const directInsert = await b.client
    .from("project_invites")
    .insert({ project_id: P, role: "editor", token_hash: sha256("x"), expires_at: new Date(Date.now() + 86_400_000).toISOString() });
  check("invites can't be inserted directly (only via the function)", Boolean(directInsert.error));

  const hashRead = await b.client.from("project_invites").select("token_hash").eq("project_id", P);
  check("owner cannot read invite token hashes", Boolean(hashRead.error));
  const ownerList = await b.client.from("project_invites").select("id, role, expires_at").eq("project_id", P);
  check("owner lists pending invites", !ownerList.error && ownerList.data?.length === 1);
  const reviewerList = await a.client.from("project_invites").select("id").eq("project_id", P);
  check("reviewer cannot list invites", (reviewerList.data?.length ?? 0) === 0);
  const outsiderList = await outsider.client.from("project_invites").select("id").eq("project_id", P);
  check("other users cannot list a brand's invites", (outsiderList.data?.length ?? 0) === 0);
  const anonList = await anon().from("project_invites").select("id");
  check("anon cannot read invites", Boolean(anonList.error) || anonList.data?.length === 0);

  const preview = await c.client.rpc("invite_preview", { p_token: token });
  check("signed-in user previews brand name and role", preview.data?.[0]?.project_name === "B renamed" && preview.data?.[0]?.role === "reviewer");
  const anonPreview = await anon().rpc("invite_preview", { p_token: token });
  check("anon cannot preview invites", Boolean(anonPreview.error) || (anonPreview.data?.length ?? 0) === 0);
  const anonAccept = await anon().rpc("accept_invite", { p_token: token });
  check("anon cannot accept an invite", Boolean(anonAccept.error));
  const badAccept = await c.client.rpc("accept_invite", { p_token: randomBytes(32).toString("base64url") });
  check("a made-up token is rejected", Boolean(badAccept.error));

  const accept = await c.client.rpc("accept_invite", { p_token: token });
  const cRole = await admin.from("project_members").select("role").eq("project_id", P).eq("user_id", c.id).maybeSingle();
  check("invitee joins with the invite's role", !accept.error && accept.data === P && cRole.data?.role === "reviewer");
  const reuse = await d.client.rpc("accept_invite", { p_token: token });
  check("a used invite can't be used again", Boolean(reuse.error));
  const usedRow = await b.client.from("project_invites").select("used_by, used_at").eq("project_id", P).single();
  check("owner sees who used the invite", usedRow.data?.used_by === c.id && Boolean(usedRow.data?.used_at));

  // Expired: rows dated in the past (via the secret key; the constraint still holds).
  const expiredToken = randomBytes(32).toString("base64url");
  await admin.from("project_invites").insert({
    project_id: P, role: "editor", token_hash: sha256(expiredToken),
    created_at: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    expires_at: new Date(Date.now() - 86_400_000).toISOString(),
  });
  const expiredAccept = await d.client.rpc("accept_invite", { p_token: expiredToken });
  check("an expired invite is rejected", Boolean(expiredAccept.error));
  const sameMessage = expiredAccept.error?.message === badAccept.error?.message;
  check("expired and unknown invites fail with the same message", sameMessage);

  const toRevoke = await b.client.rpc("create_project_invite", { p_project_id: P, p_role: "editor", p_days: 1 });
  const revoke = await b.client.from("project_invites").update({ revoked_at: new Date().toISOString() }).eq("project_id", P).is("revoked_at", null).is("used_at", null).gt("expires_at", new Date().toISOString()).select("id");
  check("owner revokes a pending invite", !revoke.error && revoke.data?.length === 1);
  const revokedAccept = await d.client.rpc("accept_invite", { p_token: toRevoke.data });
  check("a revoked invite is rejected", Boolean(revokedAccept.error));
  const unrevoke = await b.client.from("project_invites").update({ revoked_at: null }).eq("project_id", P).select("id");
  check("owner cannot un-revoke an invite", Boolean(unrevoke.error) || unrevoke.data?.length === 0);
  const roleTamper = await b.client.from("project_invites").update({ role: "editor" }).eq("project_id", P);
  check("invite role can't be edited", Boolean(roleTamper.error));
  const reviewerRevoke = await a.client.from("project_invites").update({ revoked_at: new Date().toISOString() }).eq("project_id", P).select("id");
  check("reviewer cannot revoke invites", Boolean(reviewerRevoke.error) || reviewerRevoke.data?.length === 0);

  const editorInvite = await b.client.rpc("create_project_invite", { p_project_id: P, p_role: "editor", p_days: 14 });
  const dJoin = await d.client.rpc("accept_invite", { p_token: editorInvite.data });
  const dRole = await admin.from("project_members").select("role").eq("project_id", P).eq("user_id", d.id).maybeSingle();
  check("editor invite makes an editor", !dJoin.error && dRole.data?.role === "editor");
  const editorCreates = await d.client.rpc("create_project_invite", { p_project_id: P, p_role: "reviewer", p_days: 7 });
  check("editor cannot create invites", Boolean(editorCreates.error));

  // Already a member: the role doesn't change and the invite isn't consumed.
  const memberInvite = await b.client.rpc("create_project_invite", { p_project_id: P, p_role: "editor", p_days: 7 });
  await c.client.rpc("accept_invite", { p_token: memberInvite.data });
  const cStill = await admin.from("project_members").select("role").eq("project_id", P).eq("user_id", c.id).single();
  check("an invite never changes an existing member's role", cStill.data?.role === "reviewer");

  // ---------- review links ----------
  const mk = (title, status, planned_for, extra = {}) =>
    admin.from("content_items").insert({ project_id: P, title, status, planned_for, body: `${title} body`, ...extra }).select("id").single();
  const inScope = await mk("in scope", "in_review", day(1));
  const inScope2 = await mk("in scope 2", "in_review", day(2));
  const outOfRange = await mk("too late", "in_review", day(60));
  const draft = await mk("draft", "drafting", day(1));
  const suggestion = await mk("suggestion", "in_review", day(1), { is_suggestion: true });

  const reviewerLink = await a.client.rpc("create_review_link", { p_project_id: P, p_item_id: null, p_period_start: day(0), p_period_end: day(7), p_days: 7 });
  check("reviewer cannot create review links", Boolean(reviewerLink.error));
  const crossLink = await b.client.rpc("create_review_link", { p_project_id: P, p_item_id: itemA.data.id, p_period_start: null, p_period_end: null, p_days: 7 });
  check("a review link can't point at another brand's post", Boolean(crossLink.error));
  const outsiderLink = await outsider.client.rpc("create_review_link", { p_project_id: P, p_item_id: null, p_period_start: day(0), p_period_end: day(7), p_days: 7 });
  check("non-member cannot create review links", Boolean(outsiderLink.error));
  const longPeriod = await b.client.rpc("create_review_link", { p_project_id: P, p_item_id: null, p_period_start: day(0), p_period_end: day(40), p_days: 7 });
  check("review periods are at most 31 days", Boolean(longPeriod.error));
  const longLink = await b.client.rpc("create_review_link", { p_project_id: P, p_item_id: null, p_period_start: day(0), p_period_end: day(7), p_days: 31 });
  check("review links last at most 30 days", Boolean(longLink.error));
  const bothScopes = await b.client.rpc("create_review_link", { p_project_id: P, p_item_id: inScope.data.id, p_period_start: day(0), p_period_end: day(7), p_days: 7 });
  check("a review link is one post or one period, not both", Boolean(bothScopes.error));

  const link = await d.client.rpc("create_review_link", { p_project_id: P, p_item_id: null, p_period_start: day(0), p_period_end: day(7), p_days: 7 });
  check("editor creates a period review link", !link.error && /^[A-Za-z0-9_-]{43}$/.test(link.data ?? ""));
  const linkHash = await b.client.from("review_links").select("token_hash").eq("project_id", P);
  check("review link hashes are unreadable", Boolean(linkHash.error));
  const reviewerSeesLinks = await a.client.from("review_links").select("id").eq("project_id", P);
  check("reviewer cannot list review links", (reviewerSeesLinks.data?.length ?? 0) === 0);
  const anonLinks = await anon().from("review_links").select("id");
  check("anon cannot read review links", Boolean(anonLinks.error) || anonLinks.data?.length === 0);

  const anonPage = await anon().rpc("review_page", { p_token: link.data });
  check("anon cannot call review_page directly", Boolean(anonPage.error));
  const userPage = await outsider.client.rpc("review_page", { p_token: link.data });
  check("signed-in users cannot call review_page directly", Boolean(userPage.error));
  const anonDecide = await anon().rpc("review_decide", { p_token: link.data, p_item_id: inScope.data.id, p_decision: "approve", p_guest_name: "x", p_comment: "" });
  check("anon cannot call review_decide directly", Boolean(anonDecide.error));

  const page = await admin.rpc("review_page", { p_token: link.data });
  const ids = (page.data?.items ?? []).map((i) => i.id);
  check("review page shows in-scope posts", ids.includes(inScope.data.id) && ids.includes(inScope2.data.id));
  check("review page hides out-of-range posts, drafts and suggestions",
    !ids.includes(outOfRange.data.id) && !ids.includes(draft.data.id) && !ids.includes(suggestion.data.id));
  check("review page hides other brands' posts", !ids.includes(itemA.data.id));
  const allowedKeys = ["body", "channel_name", "id", "planned_for", "platform", "scheduled_at", "status", "title"];
  check("review page items expose only preview fields",
    (page.data?.items ?? []).every((i) => Object.keys(i).every((k) => allowedKeys.includes(k))));
  check("review page exposes only brand name and scope",
    Object.keys(page.data ?? {}).sort().join() === ["brand", "expires_at", "item_scope", "items", "period_end", "period_start"].join());
  const badPage = await admin.rpc("review_page", { p_token: randomBytes(32).toString("base64url") });
  check("unknown review token shows nothing", badPage.data === null);

  const decide = (args) => admin.rpc("review_decide", { p_token: link.data, p_guest_name: "Dilshod", p_comment: "", ...args });
  const outScope = await decide({ p_item_id: outOfRange.data.id, p_decision: "approve" });
  check("guest cannot approve an out-of-scope post", outScope.data === "not_in_scope");
  const crossDecide = await decide({ p_item_id: itemA.data.id, p_decision: "approve" });
  check("guest cannot approve another brand's post", crossDecide.data === "not_in_scope");
  const noComment = await decide({ p_item_id: inScope2.data.id, p_decision: "request_changes" });
  check("request changes needs a comment", noComment.data === "comment_required");
  const noName = await decide({ p_item_id: inScope.data.id, p_decision: "approve", p_guest_name: " " });
  check("guest must give a name", noName.data === "invalid_name");
  const approved = await decide({ p_item_id: inScope.data.id, p_decision: "approve" });
  const approvedRow = await admin.from("content_items").select("status").eq("id", inScope.data.id).single();
  check("guest approves an in-review post", approved.data === "approved" && approvedRow.data?.status === "approved");
  const again = await decide({ p_item_id: inScope.data.id, p_decision: "request_changes", p_comment: "late" });
  check("guest can only act on posts in review", again.data === "not_in_review");
  const changes = await decide({ p_item_id: inScope2.data.id, p_decision: "request_changes", p_comment: "Shorter intro please" });
  const changesRow = await admin.from("content_items").select("status").eq("id", inScope2.data.id).single();
  check("guest requests changes: post goes back to drafting", changes.data === "changes_requested" && changesRow.data?.status === "drafting");
  const guestComment = await b.client.from("item_comments").select("author_id, guest_name, kind, body").eq("item_id", inScope2.data.id);
  check("request changes leaves a guest comment members can read",
    guestComment.data?.length === 1 && guestComment.data[0].guest_name === "Dilshod" && guestComment.data[0].author_id === null && guestComment.data[0].kind === "changes_requested");

  const guestEvents = await b.client.from("item_events").select("kind, guest_name, review_link_id, from_status, to_status").eq("item_id", inScope.data.id);
  check("guest approval is in the activity log with the guest's name",
    guestEvents.data?.some((e) => e.kind === "status_changed" && e.guest_name === "Dilshod" && e.review_link_id && e.to_status === "approved"));

  await b.client.from("review_links").update({ revoked_at: new Date().toISOString() }).eq("project_id", P);
  const revokedPage = await admin.rpc("review_page", { p_token: link.data });
  check("a revoked review link shows nothing", revokedPage.data === null);
  const revokedDecide = await decide({ p_item_id: inScope.data.id, p_decision: "approve" });
  check("a revoked review link can't act", revokedDecide.data === "invalid_link");

  const itemLink = await b.client.rpc("create_review_link", { p_project_id: P, p_item_id: inScope2.data.id, p_period_start: null, p_period_end: null, p_days: 3 });
  await admin.from("content_items").update({ status: "in_review" }).eq("id", inScope2.data.id);
  const itemPage = await admin.rpc("review_page", { p_token: itemLink.data });
  check("a one-post link shows only that post", itemPage.data?.items?.length === 1 && itemPage.data.items[0].id === inScope2.data.id);
  const otherViaItemLink = await admin.rpc("review_decide", { p_token: itemLink.data, p_item_id: inScope.data.id, p_decision: "approve", p_guest_name: "x", p_comment: "" });
  check("a one-post link can't act on other posts", otherViaItemLink.data === "not_in_scope");

  // ---------- comments ----------
  const own = await c.client.from("item_comments").insert({ project_id: P, item_id: inScope.data.id, body: "Looks good", mentions: [b.id] }).select("author_id").single();
  check("reviewer comments as themselves and mentions a member", !own.error && own.data?.author_id === c.id);
  const spoof = await c.client.from("item_comments").insert({ project_id: P, item_id: inScope.data.id, author_id: b.id, body: "I am B" });
  check("cannot post a comment as another user", Boolean(spoof.error));
  const fakeGuest = await c.client.from("item_comments").insert({ project_id: P, item_id: inScope.data.id, author_id: null, guest_name: "Client", body: "x" });
  check("members cannot post as a guest", Boolean(fakeGuest.error));
  const strangerMention = await c.client.from("item_comments").insert({ project_id: P, item_id: inScope.data.id, body: "hey", mentions: [outsider.id] });
  check("cannot mention someone outside the brand", Boolean(strangerMention.error));
  const randomMention = await c.client.from("item_comments").insert({ project_id: P, item_id: inScope.data.id, body: "hey", mentions: [randomUUID()] });
  check("cannot mention a made-up user", Boolean(randomMention.error));
  const crossComment = await b.client.from("item_comments").insert({ project_id: P, item_id: itemA.data.id, body: "x" });
  check("comment can't point at another brand's post", Boolean(crossComment.error));
  const outsiderComment = await outsider.client.from("item_comments").insert({ project_id: P, item_id: inScope.data.id, body: "x" });
  check("non-member cannot comment", Boolean(outsiderComment.error));
  const outsiderRead = await outsider.client.from("item_comments").select("id").eq("project_id", P);
  check("non-member cannot read comments", (outsiderRead.data?.length ?? 0) === 0);
  const anonRead = await anon().from("item_comments").select("id");
  check("anon cannot read comments", Boolean(anonRead.error) || anonRead.data?.length === 0);
  const tooLong = await c.client.from("item_comments").insert({ project_id: P, item_id: inScope.data.id, body: "x".repeat(2001) });
  check("comments are at most 2000 characters", Boolean(tooLong.error));
  const edit = await c.client.from("item_comments").update({ body: "edited" }).eq("author_id", c.id).select("id");
  check("comments are immutable", Boolean(edit.error) || edit.data?.length === 0);
  const deleteOthers = await c.client.from("item_comments").delete().eq("item_id", inScope2.data.id).select("id");
  check("cannot delete someone else's comment", (deleteOthers.data?.length ?? 0) === 0);
  const deleteOwn = await c.client.from("item_comments").delete().eq("author_id", c.id).select("id");
  check("can delete own comment", deleteOwn.data?.length === 1);

  // ---------- activity log ----------
  await d.client.from("content_items").update({ status: "in_review" }).eq("id", draft.data.id);
  const memberEvent = await a.client.from("item_events").select("actor_id, from_status, to_status").eq("item_id", draft.data.id);
  check("status change by a member is logged with the actor",
    memberEvent.data?.some((e) => e.actor_id === d.id && e.from_status === "drafting" && e.to_status === "in_review"));
  const commentEvents = await b.client.from("item_events").select("kind").eq("item_id", inScope.data.id).eq("kind", "commented");
  check("comments are logged", (commentEvents.data?.length ?? 0) >= 1);
  const forge = await b.client.from("item_events").insert({ project_id: P, item_id: inScope.data.id, kind: "status_changed", to_status: "approved" });
  check("users cannot write activity events", Boolean(forge.error));
  const wipe = await b.client.from("item_events").delete().eq("item_id", inScope.data.id).select("id");
  check("users cannot delete activity events", Boolean(wipe.error) || wipe.data?.length === 0);
  const outsiderEvents = await outsider.client.from("item_events").select("id").eq("project_id", P);
  check("non-member cannot read activity", (outsiderEvents.data?.length ?? 0) === 0);
  const anonEvents = await anon().from("item_events").select("id");
  check("anon cannot read activity", Boolean(anonEvents.error) || anonEvents.data?.length === 0);

  // Removed members lose access to comments and invites they had.
  await admin.from("project_members").delete().eq("project_id", P).eq("user_id", c.id);
  const removedRead = await c.client.from("item_comments").select("id").eq("project_id", P);
  check("removed member cannot read comments", (removedRead.data?.length ?? 0) === 0);
  void projectA;
}
