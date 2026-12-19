"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getT } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { ASSET_COLUMNS, NAME_MAX, TEXT_ASSET_KINDS, TEXT_MAX, type Asset } from "./fields";

export type ActionState = { error?: string; ok?: boolean };

const kindSchema = z.enum(TEXT_ASSET_KINDS);

const assetInput = z
  .object({
    kind: kindSchema,
    name: z.string().trim().min(1, "Give it a name.").max(NAME_MAX, "Keep the name under {max} characters."),
    // Snippets are inserted verbatim: only leading blank lines and trailing whitespace are dropped.
    text: z.string().max(TEXT_MAX, "Keep the text under {max} characters."),
    channelId: z.uuid().nullable(),
  })
  .transform((v) => ({ ...v, text: v.text.replace(/^\s*\n/, "").trimEnd() }))
  .superRefine((v, ctx) => {
    if (v.kind !== "glossary" && v.text.trim().length === 0) {
      ctx.addIssue({ code: "custom", path: ["text"], message: v.kind === "snippet" ? "Add the snippet text." : "Paste the post text." });
    }
    if (v.kind !== "snippet" && v.channelId) {
      ctx.addIssue({ code: "custom", path: ["channelId"], message: "Only snippets can belong to one channel." });
    }
  });

export type AssetInput = z.input<typeof assetInput>;

function libraryPath(projectId: string) {
  return `/projects/${projectId}/library`;
}

// RLS (assets_write → can_edit_project) is the real guard; this gives reviewers a clear message.
async function requireEditor(projectId: string) {
  const [supabase, t] = await Promise.all([createClient(), getT()]);
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: t("Your session expired. Sign in again.") } as const;
  const { data: membership, error } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { error: error.message } as const;
  if (!membership || membership.role === "reviewer") return { error: t("Only owners and editors can change the Library.") } as const;
  return { supabase } as const;
}

export async function saveAsset(projectId: string, assetId: string | null, input: AssetInput): Promise<ActionState & { asset?: Asset }> {
  const t = await getT();
  if (!z.uuid().safeParse(projectId).success) return { error: t("Brand not found.") };
  if (assetId !== null && !z.uuid().safeParse(assetId).success) return { error: t("That item was not found.") };
  const parsed = assetInput.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue && t(issue.message, { max: issue.path[0] === "name" ? NAME_MAX : TEXT_MAX }) };
  }

  const auth = await requireEditor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { kind, name, text, channelId } = parsed.data;
  const values = { name, text_value: text, channel_id: kind === "snippet" ? channelId : null };

  const query = assetId
    ? auth.supabase.from("assets").update(values).eq("id", assetId).eq("project_id", projectId).eq("kind", kind)
    : auth.supabase.from("assets").insert({ ...values, project_id: projectId, kind });
  const { data, error } = await query.select(ASSET_COLUMNS).maybeSingle();
  if (error) {
    // assets_one_signature_per_scope: a starred snippet moved to a scope that already has a signature.
    if (error.code === "23505") return { error: t("That channel already has a signature. Unstar one of them first.") };
    return { error: error.message };
  }
  if (!data) return { error: t("That item was not found.") };

  revalidatePath(libraryPath(projectId));
  return { ok: true, asset: data as Asset };
}

/**
 * Stars a snippet as the signature for its scope (its channel, or all channels), or unstars it.
 * Starring replaces the scope's previous signature: at most one per scope (unique index in the DB).
 */
export async function setSignature(projectId: string, assetId: string, on: boolean): Promise<ActionState> {
  const t = await getT();
  if (!z.uuid().safeParse(projectId).success || !z.uuid().safeParse(assetId).success) return { error: t("That snippet was not found.") };
  const auth = await requireEditor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { supabase } = auth;

  const { data: asset, error } = await supabase
    .from("assets")
    .select("id, channel_id")
    .eq("id", assetId)
    .eq("project_id", projectId)
    .eq("kind", "snippet")
    .maybeSingle();
  if (error) return { error: error.message };
  if (!asset) return { error: t("That snippet was not found.") };

  if (on) {
    const others = supabase.from("assets").update({ auto_append: false }).eq("project_id", projectId).eq("auto_append", true).neq("id", assetId);
    const { error: clearError } = await (asset.channel_id ? others.eq("channel_id", asset.channel_id) : others.is("channel_id", null));
    if (clearError) return { error: clearError.message };
  }
  const { error: starError } = await supabase.from("assets").update({ auto_append: on }).eq("id", assetId).eq("project_id", projectId);
  if (starError) return { error: starError.code === "23505" ? t("Another signature was just starred here. Refresh and try again.") : starError.message };

  revalidatePath(libraryPath(projectId));
  return { ok: true };
}

export async function deleteAsset(projectId: string, assetId: string): Promise<ActionState & { asset?: Asset }> {
  const t = await getT();
  if (!z.uuid().safeParse(assetId).success) return { error: t("That item was not found.") };
  const auth = await requireEditor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { data, error } = await auth.supabase
    .from("assets")
    .delete()
    .eq("id", assetId)
    .eq("project_id", projectId)
    .in("kind", TEXT_ASSET_KINDS)
    .select(ASSET_COLUMNS)
    .maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: t("That item was already gone.") };
  revalidatePath(libraryPath(projectId));
  return { ok: true, asset: data as Asset };
}

const restoreSchema = z.object({
  id: z.uuid(),
  kind: kindSchema,
  name: z.string().min(1).max(NAME_MAX),
  text_value: z.string().max(TEXT_MAX),
  channel_id: z.uuid().nullable(),
  created_at: z.string(),
});

// Undo for a delete: re-inserts the same row (same id and creation time, so it keeps its place).
export async function restoreAsset(projectId: string, asset: Asset): Promise<ActionState> {
  const parsed = restoreSchema.safeParse(asset);
  if (!parsed.success) return { error: (await getT())("Couldn't restore it.") };
  const auth = await requireEditor(projectId);
  if ("error" in auth) return { error: auth.error };
  const { error } = await auth.supabase.from("assets").insert({ ...parsed.data, project_id: projectId });
  if (error) return { error: error.message };
  revalidatePath(libraryPath(projectId));
  return { ok: true };
}

export type PickerSnippet = Pick<Asset, "id" | "name" | "text_value" | "channel_id">;

// For SnippetPicker: brand-wide snippets plus the ones for this channel. Members (incl. reviewers) can read.
export async function listSnippets(projectId: string, channelId: string | null): Promise<ActionState & { snippets?: PickerSnippet[] }> {
  if (!z.uuid().safeParse(projectId).success) return { error: (await getT())("Brand not found.") };
  if (channelId !== null && !z.uuid().safeParse(channelId).success) return { error: (await getT())("Channel not found.") };
  const supabase = await createClient();
  let query = supabase
    .from("assets")
    .select("id, name, text_value, channel_id")
    .eq("project_id", projectId)
    .eq("kind", "snippet")
    .not("text_value", "is", null)
    .order("created_at", { ascending: true });
  query = channelId ? query.or(`channel_id.is.null,channel_id.eq.${channelId}`) : query.is("channel_id", null);
  const { data, error } = await query;
  if (error) return { error: error.message };
  return { ok: true, snippets: data as PickerSnippet[] };
}
