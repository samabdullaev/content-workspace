import "server-only";
import { createAdminClient, type Db } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";

// Who is calling the MCP server. A key acts as its user, limited by the user's memberships (read live on
// every request) and by the key's own scope and brand list. All checks run in the database functions
// api_key_authenticate() / api_key_brands() (supabase/migrations/*_agents_api.sql); data is then read
// with the admin client, always filtered to a brand this principal may reach.

/** Requests per key per minute. */
export const API_KEY_RATE_PER_MINUTE = 60;

export type Scope = Database["public"]["Enums"]["api_key_scope"];
export type KeyBrand = Database["public"]["Functions"]["api_key_brands"]["Returns"][number];

export type Principal = {
  keyId: string;
  userId: string;
  scope: Scope;
  admin: Db;
};

export class AgentError extends Error {}

export type AuthResult = { ok: true; principal: Principal } | { ok: false; status: 401 | 429; error: string };

export async function authenticate(authorization: string | null): Promise<AuthResult> {
  const match = /^Bearer\s+(\S+)$/i.exec(authorization?.trim() ?? "");
  if (!match) return { ok: false, status: 401, error: "Send your Postbrain API key as: Authorization: Bearer pb_live_…" };
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("api_key_authenticate", { p_key: match[1], p_per_minute: API_KEY_RATE_PER_MINUTE });
  if (error) throw new Error(`api_key_authenticate failed: ${error.message}`);
  const row = data[0];
  if (!row) return { ok: false, status: 401, error: "This API key is invalid or was revoked." };
  if (row.rate_limited) return { ok: false, status: 429, error: `Too many requests: up to ${API_KEY_RATE_PER_MINUTE} a minute per key.` };
  return { ok: true, principal: { keyId: row.key_id, userId: row.user_id, scope: row.scope, admin } };
}

export async function listKeyBrands(p: Principal): Promise<KeyBrand[]> {
  const { data, error } = await p.admin.rpc("api_key_brands", { p_key_id: p.keyId });
  if (error) throw new Error(`api_key_brands failed: ${error.message}`);
  return data;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function writeError(brand: KeyBrand, p: Principal) {
  return p.scope !== "write"
    ? "This API key is read-only. Create a key with write access to change posts."
    : `You are a ${brand.role} on ${brand.name}: only owners and editors can change posts.`;
}

/** A brand by id or exact name (case-insensitive) that this key can reach; with write, also the right to change it. */
export async function requireBrand(p: Principal, ref: string, opts: { write?: boolean } = {}): Promise<KeyBrand> {
  const brands = await listKeyBrands(p);
  const needle = ref.trim();
  const brand = UUID.test(needle)
    ? brands.find((b) => b.project_id === needle.toLowerCase())
    : brands.filter((b) => b.name.toLowerCase() === needle.toLowerCase()).at(0);
  if (!brand) throw new AgentError(`No brand "${needle}" for this key. Call list_brands to see the ones you can use.`);
  if (opts.write && !brand.can_write) throw new AgentError(writeError(brand, p));
  return brand;
}

/** A post this key can reach (by id); with write, also the right to change it. */
export async function requirePost(p: Principal, postId: string, opts: { write?: boolean } = {}) {
  if (!UUID.test(postId.trim())) throw new AgentError("Post ids are UUIDs. Call list_posts to find one.");
  const { data: post, error } = await p.admin
    .from("content_items")
    .select("id, project_id, title, raw_input, angle, body, language, rubric_id, channel_id, status, platform_fields, planned_for, scheduled_at, published_at, published_url, publish_error")
    .eq("id", postId.trim())
    .maybeSingle();
  if (error) throw new Error(error.message);
  const brands = post ? await listKeyBrands(p) : [];
  const brand = post ? brands.find((b) => b.project_id === post.project_id) : undefined;
  // Same answer for "doesn't exist" and "not yours", so ids can't be probed.
  if (!post || !brand) throw new AgentError("Post not found.");
  if (opts.write && !brand.can_write) throw new AgentError(writeError(brand, p));
  return { post, brand };
}
