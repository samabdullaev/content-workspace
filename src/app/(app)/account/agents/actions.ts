"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { MAX_ATTEMPTS, deliver } from "@/lib/webhooks/deliver";
import { SUBSCRIBABLE_EVENTS } from "@/lib/webhooks/events";
import { checkWebhookUrl } from "@/lib/webhooks/ssrf";
import { getT } from "@/lib/i18n/server";

// Account → AI agents & API. Keys and webhooks are created by database functions that return the secret
// once (create_api_key / create_webhook, supabase/migrations/*_agents_api.sql); users can never read the
// stored hash or signing secret afterwards.

type Result<T = object> = { error?: string } & Partial<T>;

// Settings → Integrations: the agents, keys and webhooks pages all show this data.
// Both addresses of each page: /account/<section> and inside a brand /projects/[id]/settings/<section>.
const PAGES = ["agents", "keys", "webhooks"].flatMap((section) => [`/account/${section}`, `/projects/[projectId]/settings/${section}`]);
const SESSION_EXPIRED = "Your session expired. Sign in again.";
const TESTS_PER_10_MINUTES = 5;

async function session() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims.sub ?? null };
}

/** Database errors raised on purpose (22023, 42501, 54000) carry a message fit to show. */
function friendly(error: { code?: string; message: string }, fallback: string) {
  return ["22023", "42501", "54000"].includes(error.code ?? "") ? error.message.replace(/^./, (c) => c.toUpperCase()) + "." : fallback;
}

// ---------- API keys ----------

const keyInput = z.object({
  name: z.string().trim().min(1, "Name the key, e.g. “Claude Code on my laptop”.").max(60, "Keep the name under 60 characters."),
  scope: z.enum(Constants.public.Enums.api_key_scope),
  projectIds: z.array(z.string().uuid()).min(1, "Pick at least one brand.").max(50).nullable(),
});

export async function createApiKey(input: z.input<typeof keyInput>): Promise<Result<{ key: string }>> {
  const t = await getT();
  const parsed = keyInput.safeParse(input);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };
  const { data, error } = await supabase.rpc("create_api_key", {
    p_name: parsed.data.name,
    p_scope: parsed.data.scope,
    ...(parsed.data.projectIds ? { p_project_ids: parsed.data.projectIds } : {}),
  });
  if (error) {
    console.error("create_api_key failed", error);
    return { error: friendly(error, t("Couldn't create the key. Try again.")) };
  }
  const created = z.object({ key: z.string() }).parse(data);
  for (const page of PAGES) revalidatePath(page);
  return { key: created.key };
}

export async function revokeApiKey(id: string): Promise<Result> {
  const t = await getT();
  if (!z.string().uuid().safeParse(id).success) return { error: t("Key not found.") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };
  const { data, error } = await supabase.rpc("revoke_api_key", { p_id: id });
  if (error) return { error: t("Couldn't revoke the key. Try again.") };
  if (!data) return { error: t("This key was already revoked.") };
  for (const page of PAGES) revalidatePath(page);
  return {};
}

// ---------- webhooks ----------

const webhookInput = z.object({
  projectId: z.string().uuid(),
  url: z.string().trim().min(1, "Paste the URL that should receive events.").max(2000),
  events: z.array(z.enum(SUBSCRIBABLE_EVENTS as [string, ...string[]])).min(1, "Pick at least one event."),
});

export async function createWebhook(input: z.input<typeof webhookInput>): Promise<Result<{ secret: string }>> {
  const t = await getT();
  const parsed = webhookInput.safeParse(input);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };
  // SSRF guard: https, port 443, public addresses only (checked again before every send).
  const urlProblem = await checkWebhookUrl(parsed.data.url);
  if (urlProblem) return { error: t(urlProblem) };
  const { data, error } = await supabase.rpc("create_webhook", {
    p_project_id: parsed.data.projectId,
    p_url: parsed.data.url,
    p_events: parsed.data.events as (typeof SUBSCRIBABLE_EVENTS)[number][],
  });
  if (error) {
    console.error("create_webhook failed", error);
    return { error: friendly(error, t("Couldn't add the webhook. Try again.")) };
  }
  const created = z.object({ secret: z.string() }).parse(data);
  for (const page of PAGES) revalidatePath(page);
  return { secret: created.secret };
}

export async function deleteWebhook(id: string): Promise<Result> {
  const t = await getT();
  if (!z.string().uuid().safeParse(id).success) return { error: t("Webhook not found.") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };
  // RLS: owners and editors of the webhook's brand only.
  const { data, error } = await supabase.from("webhooks").delete().eq("id", id).select("id");
  if (error || !data.length) return { error: t("Webhook not found, or you can't change it.") };
  for (const page of PAGES) revalidatePath(page);
  return {};
}

export async function setWebhookActive(id: string, active: boolean): Promise<Result> {
  const t = await getT();
  if (!z.string().uuid().safeParse(id).success) return { error: t("Webhook not found.") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };
  const { data, error } = await supabase.from("webhooks").update({ active }).eq("id", id).select("id");
  if (error || !data.length) return { error: t("Webhook not found, or you can't change it.") };
  for (const page of PAGES) revalidatePath(page);
  return {};
}

/** Sends a signed 'ping' right away and records it with the other deliveries. Sent once, never retried. */
export async function sendTestEvent(id: string): Promise<Result<{ delivered: boolean; detail: string }>> {
  const t = await getT();
  if (!z.string().uuid().safeParse(id).success) return { error: t("Webhook not found.") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };
  // Access check with the user's client (RLS: owners and editors of the brand).
  const { data: hook } = await supabase.from("webhooks").select("id, project_id").eq("id", id).maybeSingle();
  if (!hook) return { error: t("Webhook not found, or you can't change it.") };

  const admin = createAdminClient();
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await admin
    .from("webhook_deliveries")
    .select("id", { count: "exact", head: true })
    .eq("webhook_id", id)
    .eq("event", "ping")
    .gte("created_at", since);
  if ((count ?? 0) >= TESTS_PER_10_MINUTES) return { error: t("That's a lot of tests. Wait a few minutes.") };

  const { data: row, error } = await admin
    .from("webhook_deliveries")
    .insert({
      webhook_id: id,
      project_id: hook.project_id,
      event: "ping",
      data: { message: "Test event from Postbrain. Your webhook works." },
      // Counted as the last attempt, and leased, so the cron never retries a test.
      attempts: MAX_ATTEMPTS,
      next_attempt_at: new Date(Date.now() + 2 * 60_000).toISOString(),
    })
    .select("id, event_id, webhook_id, project_id, event, data, attempts, created_at, webhook:webhooks(url, secret), project:projects(name)")
    .single();
  if (error || !row.webhook || !row.project) {
    console.error("test delivery insert failed", error);
    return { error: t("Couldn't send the test. Try again.") };
  }
  const { webhook, project, ...rest } = row;
  const result = await deliver(admin, { ...rest, url: webhook.url, secret: webhook.secret, brand_name: project.name });
  for (const page of PAGES) revalidatePath(page);
  return result.ok
    ? { delivered: true, detail: t("Delivered (HTTP {status}).", { status: result.status }) }
    : { delivered: false, detail: result.error };
}
