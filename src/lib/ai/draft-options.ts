import "server-only";
import { AiError, generate, type CallSpec, type Payer } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { DRAFT_SYSTEM, draftSchema } from "@/lib/ai/prompts/draft";
import { FORMAT_LABELS, GOAL_LABELS, LANGUAGE_LABELS, PLATFORMS } from "@/lib/constants";
import { appendSignature, signatureFor } from "@/lib/signatures";
import type { Db } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import type { z } from "zod";

type Row = Database["public"]["Tables"]["content_items"]["Row"];

// The one "write three options" core: the editor's Draft button (items/[itemId]/actions.ts, user's session
// and daily cap) and Autopilot's draft-ahead step (admin client, weekly budget) both call this.
// Callers check access and save the notes first; this writes the options and moves idea → drafting.
// Errors are AiError with a message fit to show, as the editor action returned them before.

export type DraftItem = Pick<Row, "id" | "title" | "raw_input" | "angle" | "language" | "rubric_id" | "channel_id" | "status">;

/** Brand context loaded once per caller; Autopilot drafts several posts from one load. */
export type BrandContext = Awaited<ReturnType<typeof loadBrandContext>>;

/** The draft request for one item: brand context as the cached block, the item-specific parts in the prompt. */
export async function draftCall({ db, projectId, brand, item, notes }: { db: Db; projectId: string; brand: BrandContext; item: DraftItem; notes: string }): Promise<CallSpec & { language: DraftItem["language"] }> {
  const rubric = brand.rubrics.find((r) => r.id === item.rubric_id);
  const channel = brand.channels.find((c) => c.id === item.channel_id);
  const language = channel?.language ?? item.language;
  const { data: recent } = await db
    .from("content_items")
    .select("body")
    .eq("project_id", projectId)
    .neq("id", item.id)
    .not("body", "is", null)
    .order("updated_at", { ascending: false })
    .limit(10);

  return {
    language,
    system: DRAFT_SYSTEM,
    effort: "medium",
    context: brand.text,
    prompt: `<recent_posts_do_not_repeat>
${(recent ?? []).map((r) => `---\n${r.body}`).join("\n") || "(none)"}
</recent_posts_do_not_repeat>

<item>
Title: ${item.title}
Rubric: ${rubric ? `${rubric.name} (${GOAL_LABELS[rubric.goal]}, ${FORMAT_LABELS[rubric.format]}). ${rubric.description ?? ""}` : "none"}
Channel: ${channel ? `${PLATFORMS[channel.platform].label}, max ${PLATFORMS[channel.platform].maxChars} characters` : "Telegram"}
Language: ${LANGUAGE_LABELS[language]}
</item>
${item.angle ? `\n<planned_angle>\nPostbrain's own idea for this post when it planned it: a direction to follow, not a fact. Never treat it as something that happened.\n${item.angle}\n</planned_angle>\n` : ""}

<raw_notes>
${notes || "(no notes: write from the title and brand brain, with slots for any missing facts)"}
</raw_notes>

Write the three options.`,
  };
}

/** Stores the three options (signature appended by code) and moves idea → drafting. */
export async function saveDraftOptions({
  db,
  projectId,
  item,
  language,
  result,
}: {
  db: Db;
  projectId: string;
  item: DraftItem;
  language: DraftItem["language"];
  result: z.infer<typeof draftSchema>;
}): Promise<{ options: number }> {
  // Starred signature (Library): appended by code after generation, word for word; the AI never writes it.
  const { data: signatures, error: signatureError } = await db
    .from("assets")
    .select("channel_id, text_value")
    .eq("project_id", projectId)
    .eq("kind", "snippet")
    .eq("auto_append", true);
  if (signatureError) throw new AiError(signatureError.message);
  const signature = signatureFor(signatures, item.channel_id)?.text_value;

  const order = ["typical", "bold", "rare"] as const;
  const options = order.flatMap((label) => {
    const found = result.options.find((o) => o.label === label);
    return found ? [{ item_id: item.id, label, body: appendSignature(found.body, signature) }] : [];
  });
  if (options.length === 0) throw new AiError("The AI returned no drafts. Try again.");

  const { error: clearError } = await db.from("draft_options").delete().eq("item_id", item.id);
  if (clearError) throw new AiError(clearError.message);
  const { error: insertError } = await db.from("draft_options").insert(options);
  if (insertError) throw new AiError(insertError.message);
  const { error: itemError } = await db
    .from("content_items")
    .update(item.status === "idea" ? { language, status: "drafting" as const } : { language })
    .eq("id", item.id);
  if (itemError) throw new AiError(itemError.message);
  return { options: options.length };
}

export async function writeDraftOptions({
  db,
  projectId,
  item,
  notes,
  payer,
  context,
  usageId,
}: {
  db: Db;
  projectId: string;
  item: DraftItem;
  notes: string;
  payer: Payer;
  context?: BrandContext;
  /** Already-reserved ai_usage row (Autopilot's batch fallback), so a retry doesn't spend the budget twice. */
  usageId?: number;
}): Promise<{ options: number }> {
  const brand = context ?? (await loadBrandContext(projectId, db));
  if (!brand.onboarded) throw new AiError("Set up the brand brain first.");
  const { language, ...spec } = await draftCall({ db, projectId, brand, item, notes });
  const result = await generate({ ...payer, ...spec, action: "draft_options", projectId, usageId, schema: draftSchema });
  return saveDraftOptions({ db, projectId, item, language, result });
}
