// Learning from the user's own AI assistant: agent_propose_rule / agent_submit_draft (MCP propose_rule and
// submit_draft, src/lib/agents/learning.ts). Called from rls.test.mjs.
// Migration: supabase/migrations/20261220020100_agent_learning.sql.

export async function agentLearningChecks({ admin, signedInUser, check, a, b, projectA, projectB }) {
  const A = projectA.data.id; // a owns A
  const B = projectB.data.id; // b owns B
  const stamp = Date.now();
  const reviewer = await signedInUser("learning-reviewer");
  await admin.from("project_members").insert({ project_id: B, user_id: reviewer.id, role: "reviewer" });

  const bWrite = (await b.client.rpc("create_api_key", { p_name: "learning write", p_scope: "write" })).data;
  const bRead = (await b.client.rpc("create_api_key", { p_name: "learning read", p_scope: "read" })).data;
  // An owner of another brand only (a is a reviewer on B at this point of the suite, so not a stranger).
  const outsider = await signedInUser("learning-outsider");
  const outsiderBrand = await outsider.client.from("projects").insert({ name: `Outsider ${stamp}`, type: "startup", owner_id: outsider.id }).select("id").single();
  check("learning: outsider owns another brand", Boolean(outsiderBrand.data?.id));
  const aWrite = (await outsider.client.rpc("create_api_key", { p_name: "learning other", p_scope: "write" })).data;
  const rWrite = (await reviewer.client.rpc("create_api_key", { p_name: "learning reviewer", p_scope: "write" })).data;
  check("learning: test keys created", Boolean(bWrite?.id && bRead?.id && aWrite?.id && rWrite?.id));

  const propose = (keyId, fields) =>
    admin.rpc("agent_propose_rule", {
      p_key_id: keyId,
      p_project_id: B,
      p_kind: "never",
      p_text: `Never use hype words ${stamp}`,
      p_evidence: "User: don't use hype words like 'revolutionary'",
      ...fields,
    });

  // ---------- propose_rule ----------
  const first = await propose(bWrite.id, {});
  check("owner's write key proposes a rule", !first.error && first.data?.result === "proposed");
  const row = await admin.from("brand_rules").select("source, status, evidence, item_id").eq("id", first.data?.rule_id).single();
  check("the rule is proposed, from the assistant, with evidence", row.data?.source === "agent" && row.data?.status === "proposed" && row.data?.evidence?.includes("hype"));
  const ownerSees = await b.client.from("brand_rules").select("id").eq("id", first.data?.rule_id);
  check("the owner sees the proposed rule in the app", ownerSees.data?.length === 1);

  const dupe = await propose(bWrite.id, { p_text: `  never USE hype-words, ${stamp}!` });
  check("same rule in other case/punctuation is a duplicate", !dupe.error && dupe.data?.result === "duplicate" && dupe.data?.rule_id === first.data?.rule_id);
  await b.client.from("brand_rules").update({ status: "dismissed" }).eq("id", first.data?.rule_id);
  const dismissedDupe = await propose(bWrite.id, {});
  check("a dismissed rule is not proposed again", dismissedDupe.data?.result === "duplicate" && dismissedDupe.data?.status === "dismissed");
  const cyr = await propose(bWrite.id, { p_text: `Никогда не пишите «революционный» ${stamp}`, p_kind: "never" });
  const cyrDupe = await propose(bWrite.id, { p_text: `никогда не пишите революционный ${stamp}.` });
  check("Cyrillic rules dedupe too (letters kept, punctuation dropped)", cyr.data?.result === "proposed" && cyrDupe.data?.result === "duplicate");
  const manual = await b.client.from("brand_rules").insert({ project_id: B, kind: "always", text: `Always end with the meetup time ${stamp}`, source: "manual" });
  const manualDupe = await propose(bWrite.id, { p_kind: "always", p_text: `always end with the meetup time ${stamp}` });
  check("an existing active rule is not proposed again", !manual.error && manualDupe.data?.result === "duplicate" && manualDupe.data?.status === "active");

  const cross = await propose(aWrite.id, { p_text: `Cross tenant ${stamp}` });
  check("another brand's key cannot propose a rule (cross-tenant)", cross.error?.code === "P0002");
  const crossCount = await admin.from("brand_rules").select("id", { count: "exact", head: true }).eq("project_id", B).eq("text", `Cross tenant ${stamp}`);
  check("nothing was written cross-tenant", crossCount.count === 0);
  const asReviewer = await propose(rWrite.id, { p_text: `Reviewer rule ${stamp}` });
  check("a reviewer's write key cannot propose a rule", asReviewer.error?.code === "42501");
  const asRead = await propose(bRead.id, { p_text: `Read key rule ${stamp}` });
  check("a read-only key cannot propose a rule", asRead.error?.code === "42501");
  const itemA = await a.client.from("content_items").insert({ project_id: A, title: `A post ${stamp}`, status: "idea" }).select("id").single();
  const foreignItem = await propose(bWrite.id, { p_text: `Foreign item ${stamp}`, p_item_id: itemA.data?.id });
  check("a rule cannot point at another brand's post", foreignItem.error?.code === "P0002");
  const longEvidence = await propose(bWrite.id, { p_text: `Long evidence ${stamp}`, p_evidence: "x".repeat(601) });
  check("evidence over 600 characters is refused", longEvidence.error?.code === "22023");
  const noEvidence = await propose(bWrite.id, { p_text: `No evidence ${stamp}`, p_evidence: "  " });
  check("a rule needs evidence", noEvidence.error?.code === "22023");
  const userCalls = await b.client.rpc("agent_propose_rule", {
    p_key_id: bWrite.id, p_project_id: B, p_kind: "never", p_text: `Direct ${stamp}`, p_evidence: "x",
  });
  check("signed-in users cannot call agent_propose_rule", Boolean(userCalls.error));

  // Rate limit: 10 assistant proposals per brand per hour (2 proposed above).
  const burst = [];
  for (let i = 0; i < 9; i += 1) burst.push(await propose(bWrite.id, { p_text: `Burst rule ${i} ${stamp}`, p_kind: "style" }));
  check("proposals up to the hourly limit go through", burst.slice(0, 8).every((r) => r.data?.result === "proposed"));
  check("the 11th proposal in an hour is refused", burst[8].error?.code === "54000");

  // ---------- submit_draft ----------
  const post = await b.client.from("content_items").insert({ project_id: B, title: `Agent draft ${stamp}`, status: "idea" }).select("id").single();
  const P = post.data?.id;
  await admin.from("draft_options").insert({ item_id: P, label: "typical", body: "Postbrain option", chosen: true });
  const submit = (keyId, body, name) =>
    admin.rpc("agent_submit_draft", { p_key_id: keyId, p_item_id: P, p_body: body, ...(name ? { p_agent_name: name } : {}) });

  const sub1 = await submit(bWrite.id, "First draft from Claude [date]", "Claude");
  check("owner's write key submits a draft", !sub1.error && sub1.data?.status === "drafting" && sub1.data?.previous_status === "idea");
  const sub2 = await submit(bWrite.id, "Second draft from Claude", "Claude");
  const options = await b.client.from("draft_options").select("label, body, chosen, agent_name").eq("item_id", P);
  const agentOptions = options.data?.filter((o) => o.label === "agent") ?? [];
  check("a new submission replaces the assistant's last one", !sub2.error && agentOptions.length === 1 && agentOptions[0].body === "Second draft from Claude");
  check("the assistant's draft is the only chosen option", agentOptions[0]?.chosen === true && options.data?.filter((o) => o.chosen).length === 1);
  check("the assistant's name is kept", agentOptions[0]?.agent_name === "Claude");
  check("Postbrain's own options stay", options.data?.some((o) => o.label === "typical" && !o.chosen));
  const item = await b.client.from("content_items").select("body, status").eq("id", P).single();
  check("the post text is the submitted draft, in drafting", item.data?.body === "Second draft from Claude" && item.data?.status === "drafting");

  // learn-from-edit reads the chosen option and the saved body: an edit makes them differ.
  await b.client.from("content_items").update({ body: "Second draft, edited by the founder" }).eq("id", P);
  const chosen = await b.client.from("draft_options").select("body").eq("item_id", P).eq("chosen", true).maybeSingle();
  const edited = await b.client.from("content_items").select("body").eq("id", P).single();
  check("after the user's edit, the chosen assistant draft and the post differ (learn-from-edit input)", chosen.data?.body === "Second draft from Claude" && edited.data?.body !== chosen.data?.body);

  const crossSubmit = await submit(aWrite.id, "Cross tenant draft");
  check("another brand's key cannot submit a draft (cross-tenant)", crossSubmit.error?.code === "P0002");
  const reviewerSubmit = await submit(rWrite.id, "Reviewer draft");
  check("a reviewer's write key cannot submit a draft", reviewerSubmit.error?.code === "42501");
  const readSubmit = await submit(bRead.id, "Read key draft");
  check("a read-only key cannot submit a draft", readSubmit.error?.code === "42501");
  const unknown = await admin.rpc("agent_submit_draft", { p_key_id: bWrite.id, p_item_id: crypto.randomUUID(), p_body: "x" });
  check("an unknown post looks the same as someone else's", unknown.error?.code === "P0002");
  const afterRefusals = await b.client.from("content_items").select("body").eq("id", P).single();
  check("refused submissions changed nothing", afterRefusals.data?.body === "Second draft, edited by the founder");
  const empty = await submit(bWrite.id, "   ");
  check("an empty draft is refused", empty.error?.code === "22023");
  const userSubmit = await b.client.rpc("agent_submit_draft", { p_key_id: bWrite.id, p_item_id: P, p_body: "x" });
  check("signed-in users cannot call agent_submit_draft", Boolean(userSubmit.error));
  const nameOnOther = await admin.from("draft_options").insert({ item_id: P, label: "bold", body: "x", agent_name: "Claude" });
  check("only assistant options carry an assistant name", Boolean(nameOnOther.error));

  await admin.from("content_items").update({ status: "approved" }).eq("id", P);
  const approvedSubmit = await submit(bWrite.id, "Late draft");
  check("approved posts don't take new drafts", approvedSubmit.error?.code === "22023");

  await b.client.rpc("revoke_api_key", { p_id: bWrite.id });
  const revoked = await propose(bWrite.id, { p_text: `After revoke ${stamp}` });
  check("a revoked key cannot propose rules", revoked.error?.code === "P0002");

  for (const k of [bRead]) await b.client.rpc("revoke_api_key", { p_id: k.id });
  await outsider.client.rpc("revoke_api_key", { p_id: aWrite.id });
  await reviewer.client.rpc("revoke_api_key", { p_id: rWrite.id });
  await admin.from("project_members").delete().eq("project_id", B).eq("user_id", reviewer.id);
}
