"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { DRAFT_SYSTEM, RULE_FROM_EDIT_SYSTEM, draftSchema, ruleFromEditSchema } from "@/lib/ai/prompts/draft";
import { FORMAT_LABELS, GOAL_LABELS, LANGUAGE_LABELS, PLATFORMS } from "@/lib/constants";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type Result = { error?: string };

function itemPath(projectId: string, itemId: string) {
  return `/projects/${projectId}/items/${itemId}`;
}

async function session() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) throw new AiError("Your session expired. Sign in again.");
  return { supabase, userId };
}

async function loadItem(projectId: string, itemId: string) {
  const { supabase, userId } = await session();
  const { data: item, error } = await supabase
    .from("content_items")
    .select("id, title, raw_input, body, language, rubric_id, channel_id, status")
    .eq("id", itemId)
    .eq("project_id", projectId)
    .single();
  if (error) throw new AiError("Post not found.");
  return { supabase, userId, item };
}

const fieldsSchema = z.object({
  title: z.string().trim().min(1, "Title can't be empty.").max(200).optional(),
  raw_input: z.string().max(20_000).optional(),
  body: z.string().max(20_000).optional(),
  language: z.enum(Constants.public.Enums.content_language).optional(),
  status: z.enum(Constants.public.Enums.item_status).optional(),
  check_text: z.boolean().optional(),
  check_media: z.boolean().optional(),
  check_design: z.boolean().optional(),
});

export async function updateItem(projectId: string, itemId: string, fields: z.input<typeof fieldsSchema>): Promise<Result> {
  const parsed = fieldsSchema.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.from("content_items").update(parsed.data).eq("id", itemId).eq("project_id", projectId);
  if (error) return { error: error.message };
  revalidatePath(itemPath(projectId, itemId));
  revalidatePath(`/projects/${projectId}/plan`);
  return {};
}

export async function draftOptions(projectId: string, itemId: string, rawInput: string): Promise<Result> {
  try {
    const { supabase, userId, item } = await loadItem(projectId, itemId);
    const notes = rawInput.slice(0, 20_000);
    const context = await loadBrandContext(projectId);
    if (!context.onboarded) return { error: "Set up the brand brain first." };

    const rubric = context.rubrics.find((r) => r.id === item.rubric_id);
    const channel = context.channels.find((c) => c.id === item.channel_id);
    const language = channel?.language ?? item.language;
    const { data: recent } = await supabase
      .from("content_items")
      .select("body")
      .eq("project_id", projectId)
      .neq("id", itemId)
      .not("body", "is", null)
      .order("updated_at", { ascending: false })
      .limit(10);

    const result = await generate({
      action: "draft_options",
      userId,
      projectId,
      system: DRAFT_SYSTEM,
      effort: "medium",
      prompt: `${context.text}

<recent_posts_do_not_repeat>
${(recent ?? []).map((r) => `---\n${r.body}`).join("\n") || "(none)"}
</recent_posts_do_not_repeat>

<item>
Title: ${item.title}
Rubric: ${rubric ? `${rubric.name} (${GOAL_LABELS[rubric.goal]}, ${FORMAT_LABELS[rubric.format]}). ${rubric.description ?? ""}` : "none"}
Channel: ${channel ? `${PLATFORMS[channel.platform].label}, max ${PLATFORMS[channel.platform].maxChars} characters` : "Telegram"}
Language: ${LANGUAGE_LABELS[language]}
</item>

<raw_notes>
${notes || "(no notes: write from the title and brand brain, with slots for any missing facts)"}
</raw_notes>

Write the three options.`,
      schema: draftSchema,
    });

    const order = ["typical", "bold", "rare"] as const;
    const options = order.flatMap((label) => {
      const found = result.options.find((o) => o.label === label);
      return found ? [{ item_id: itemId, label, body: found.body }] : [];
    });
    if (options.length === 0) return { error: "The AI returned no drafts. Try again." };

    const { error: clearError } = await supabase.from("draft_options").delete().eq("item_id", itemId);
    if (clearError) return { error: clearError.message };
    const { error: insertError } = await supabase.from("draft_options").insert(options);
    if (insertError) return { error: insertError.message };
    const { error: itemError } = await supabase
      .from("content_items")
      .update({ raw_input: notes, language, status: item.status === "idea" ? "drafting" : item.status })
      .eq("id", itemId);
    if (itemError) return { error: itemError.message };

    revalidatePath(itemPath(projectId, itemId));
    return {};
  } catch (error) {
    if (error instanceof AiError) return { error: error.message };
    throw error;
  }
}

export async function chooseOption(projectId: string, itemId: string, optionId: string): Promise<Result> {
  const supabase = await createClient();
  const { data: option, error } = await supabase
    .from("draft_options")
    .select("id, body")
    .eq("id", optionId)
    .eq("item_id", itemId)
    .single();
  if (error) return { error: "Draft not found." };
  const reset = await supabase.from("draft_options").update({ chosen: false }).eq("item_id", itemId);
  if (reset.error) return { error: reset.error.message };
  const pick = await supabase.from("draft_options").update({ chosen: true }).eq("id", option.id);
  if (pick.error) return { error: pick.error.message };
  const save = await supabase.from("content_items").update({ body: option.body }).eq("id", itemId).eq("project_id", projectId);
  if (save.error) return { error: save.error.message };
  revalidatePath(itemPath(projectId, itemId));
  return {};
}

// Save the edited text, then ask the AI what the edits say about the brand's voice.
export async function saveAndLearn(projectId: string, itemId: string, body: string): Promise<Result & { proposed?: number }> {
  try {
    const { supabase, userId } = await loadItem(projectId, itemId);
    const text = body.slice(0, 20_000);
    const save = await supabase.from("content_items").update({ body: text }).eq("id", itemId);
    if (save.error) return { error: save.error.message };

    const { data: chosen } = await supabase
      .from("draft_options")
      .select("body")
      .eq("item_id", itemId)
      .eq("chosen", true)
      .maybeSingle();
    revalidatePath(itemPath(projectId, itemId));
    if (!chosen || chosen.body.trim() === text.trim()) return { proposed: 0 };

    const { data: rules } = await supabase.from("brand_rules").select("kind, text").eq("project_id", projectId).neq("status", "dismissed");
    const result = await generate({
      action: "rule_from_edit",
      userId,
      projectId,
      system: RULE_FROM_EDIT_SYSTEM,
      effort: "low",
      prompt: `<rules>
${(rules ?? []).map((r) => `- [${r.kind}] ${r.text}`).join("\n") || "(none)"}
</rules>

<ai_draft>
${chosen.body}
</ai_draft>

<founder_version>
${text}
</founder_version>`,
      schema: ruleFromEditSchema,
    });

    if (result.rules.length > 0) {
      const { error } = await supabase.from("brand_rules").insert(
        result.rules.slice(0, 3).map((r) => ({
          project_id: projectId,
          kind: r.kind,
          text: `${r.text}`.slice(0, 500),
          source: "edit" as const,
          status: "proposed" as const,
        })),
      );
      if (error) return { error: error.message };
    }
    revalidatePath(itemPath(projectId, itemId));
    return { proposed: result.rules.length };
  } catch (error) {
    if (error instanceof AiError) return { error: error.message };
    throw error;
  }
}

export async function resolveRule(projectId: string, itemId: string, ruleId: string, accept: boolean): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("brand_rules")
    .update({ status: accept ? "active" : "dismissed" })
    .eq("id", ruleId)
    .eq("project_id", projectId)
    .eq("status", "proposed");
  if (error) return { error: error.message };
  revalidatePath(itemPath(projectId, itemId));
  revalidatePath(`/projects/${projectId}/brain`);
  return {};
}
