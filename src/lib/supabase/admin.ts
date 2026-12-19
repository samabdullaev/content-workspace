import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseUrl } from "./env";

// Bypasses RLS. Only for trusted server code (AI usage logging, cron publishing, Telegram webhooks).
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("Missing environment variable SUPABASE_SECRET_KEY");
  return createClient<Database>(supabaseUrl, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Any typed client: the signed-in user's (RLS applies) or the admin one (cron, Autopilot). */
export type Db = SupabaseClient<Database>;
