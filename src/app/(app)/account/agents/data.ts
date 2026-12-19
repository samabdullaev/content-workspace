import "server-only";
import { loadWorkspace } from "@/lib/data/brand-pulse";
import { createClient } from "@/lib/supabase/server";

const RECENT_DELIVERIES = 40;

/** Brands as Integrations pages need them: id, name and your role (keys and webhooks are scoped by brand). */
export async function loadIntegrationBrands() {
  const { brands, userId } = await loadWorkspace();
  return { userId, brands: brands.map((b) => ({ id: b.id, name: b.name, role: b.role })) };
}

export async function loadKeys(userId: string) {
  const supabase = await createClient();
  // RLS + column grants: own keys only, never the hash.
  const { data, error } = await supabase
    .from("api_keys")
    .select("id, name, prefix, scope, project_ids, last_used_at, revoked_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}

export async function loadWebhooks() {
  const supabase = await createClient();
  // Webhooks of brands you own or edit, never the secret.
  const [webhooks, deliveries] = await Promise.all([
    supabase.from("webhooks").select("id, project_id, url, events, active, created_at").order("created_at"),
    supabase
      .from("webhook_deliveries")
      .select("id, webhook_id, project_id, event, status, attempts, last_status_code, last_error, next_attempt_at, delivered_at, created_at")
      .order("created_at", { ascending: false })
      .limit(RECENT_DELIVERIES),
  ]);
  for (const res of [webhooks, deliveries]) if (res.error) throw new Error(res.error.message);
  return { webhooks: webhooks.data!, deliveries: deliveries.data! };
}
