"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getBot } from "@/lib/telegram";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { LINK_CODE_TTL_MINUTES, newLinkCode, sha256 } from "@/lib/telegram-bot";
import { getT } from "@/lib/i18n/server";

const SESSION_EXPIRED = "Your session expired. Sign in again.";
const MAX_CODES_PER_WINDOW = 5;

async function currentUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims.sub ?? null };
}

/** One-time deep link to @postbrain_bot. Only the sha256 of the code is stored; it expires in 10 minutes. */
export async function createTelegramLink(): Promise<{ error?: string; url?: string }> {
  const t = await getT();
  const { userId } = await currentUserId();
  if (!userId) return { error: t(SESSION_EXPIRED) };

  // telegram_link_codes has no RLS policies: only server code with the secret key touches it.
  const admin = createAdminClient();
  const since = new Date(Date.now() - LINK_CODE_TTL_MINUTES * 60_000).toISOString();
  const { count, error: countError } = await admin
    .from("telegram_link_codes")
    .select("code_hash", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  if (countError) {
    console.error("createTelegramLink count failed", countError);
    return { error: t("Couldn't create a link. Try again.") };
  }
  if ((count ?? 0) >= MAX_CODES_PER_WINDOW) return { error: t("Too many links in a few minutes. Use the last one or wait a bit.") };

  const code = newLinkCode();
  const { error } = await admin.from("telegram_link_codes").insert({ code_hash: sha256(code), user_id: userId });
  if (error) {
    console.error("createTelegramLink failed", error);
    return { error: t("Couldn't create a link. Try again.") };
  }

  try {
    const bot = await getBot();
    return { url: `https://t.me/${bot.username}?start=${code}` };
  } catch (err) {
    console.error("createTelegramLink getBot failed", err);
    return { error: t("Telegram didn't answer. Try again in a moment.") };
  }
}

/** Disconnect: the user deletes their own link (RLS policy telegram_links_own_delete). */
export async function disconnectTelegram(): Promise<{ error?: string }> {
  const t = await getT();
  const { supabase, userId } = await currentUserId();
  if (!userId) return { error: t(SESSION_EXPIRED) };
  const { error } = await supabase.from("telegram_links").delete().eq("user_id", userId);
  if (error) {
    console.error("disconnectTelegram failed", error);
    return { error: t("Couldn't disconnect. Try again.") };
  }
  revalidatePath("/account/telegram");
  revalidatePath("/projects/[projectId]/settings/telegram", "page");
  return {};
}

const nameSchema = z.string().trim().min(1, "Enter your name.").max(80, "Keep it under 80 characters.");

/** Settings → Profile: your display name (shown to teammates and in the sidebar). RLS: profiles_update, own row only. */
export async function updateProfileName(name: string): Promise<{ error?: string }> {
  const t = await getT();
  const parsed = nameSchema.safeParse(name);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const { supabase, userId } = await currentUserId();
  if (!userId) return { error: t(SESSION_EXPIRED) };
  const { data, error } = await supabase.from("profiles").update({ full_name: parsed.data }).eq("id", userId).select("id");
  if (error) return { error: error.message };
  if (!data.length) return { error: t("Couldn't find your profile. Sign in again.") };
  // The name shows in every page's sidebar.
  revalidatePath("/", "layout");
  return {};
}
