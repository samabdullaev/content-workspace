"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { loadMyPlan } from "@/lib/data/credits";
import { INDUSTRY_LABELS, keysOf } from "@/lib/profile-options";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

export type CreateProjectState = { error?: string; ok?: boolean };

const SESSION_EXPIRED = "Your session expired. Sign in again.";

async function session() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  return { supabase, userId: claims?.claims.sub ?? null };
}

function revalidateBrand(projectId: string, itemId?: string) {
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}/plan`);
  if (itemId) revalidatePath(`/projects/${projectId}/items/${itemId}`);
}

const createSchema = z.object({
  name: z.string().trim().min(1, "Give the brand a name.").max(80, "Keep the name under 80 characters."),
  type: z.enum(Constants.public.Enums.project_type, { error: "Pick what kind of brand this is." }),
  // Optional; checked again by projects_industry_check.
  industry: z.enum(keysOf(INDUSTRY_LABELS), { error: "Pick an industry from the list." }).nullable(),
});

export async function createProject(_: CreateProjectState, formData: FormData): Promise<CreateProjectState> {
  const t = await getT();
  const parsed = createSchema.safeParse({
    name: formData.get("name") ?? "",
    type: formData.get("type") || undefined,
    industry: formData.get("industry") || null,
  });
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };

  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };

  // Brand limit by plan (counts brands you own). The projects_brand_limit trigger is the backstop.
  const plan = await loadMyPlan(supabase);
  if (plan.brands_owned >= plan.max_brands) {
    return {
      error: t(plan.max_brands === 1 ? "Your plan includes {count} brand. Delete one or see Plan & credits." : "Your plan includes {count} brands. Delete one or see Plan & credits.", { count: plan.max_brands }),
    };
  }

  const { data: project, error } = await supabase
    .from("projects")
    .insert({ name: parsed.data.name, type: parsed.data.type, industry: parsed.data.industry, owner_id: userId })
    .select("id")
    .single();
  if (error) {
    if (error.hint === "brand_limit_reached") return { error: error.message };
    console.error("createProject failed", error);
    return { error: t("Couldn't create the brand. Try again.") };
  }

  revalidatePath("/projects");
  // First stop for a new brand: the guided setup, from brand brain to the first approved post.
  redirect(`/projects/${project.id}/start`);
}

/** Settings → General. RLS: owners and editors may update the project (can_edit_project). Empty clears it. */
export async function setProjectIndustry(projectId: string, industry: string): Promise<{ error?: string }> {
  const t = await getT();
  if (!z.uuid().safeParse(projectId).success) return { error: t("Brand not found.") };
  const parsed = z.enum(keysOf(INDUSTRY_LABELS)).nullable().safeParse(industry || null);
  if (!parsed.success) return { error: t("Pick an industry from the list.") };

  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };
  const { data, error } = await supabase.from("projects").update({ industry: parsed.data }).eq("id", projectId).select("id");
  if (error) {
    console.error("setProjectIndustry failed", error);
    return { error: t("Couldn't save. Try again.") };
  }
  if (data.length === 0) return { error: t("Only owners and editors can change the industry.") };

  revalidatePath(`/projects/${projectId}`, "layout");
  return {};
}

// ---------------------------------------------------------------------------
// Quick capture: drop a raw idea into a brand. Owners and editors only (RLS: can_edit_project).
// ---------------------------------------------------------------------------

const captureSchema = z.object({
  projectId: z.uuid(),
  text: z.string().trim().min(1, "Type an idea first.").max(20_000, "That's too long for one idea."),
  rubricId: z.uuid().nullable(),
});

export type CaptureResult = { error?: string; id?: string };

function titleFrom(text: string) {
  const firstLine = text.split("\n").find((l) => l.trim())?.trim() ?? text.trim();
  return firstLine.length > 200 ? `${firstLine.slice(0, 199)}…` : firstLine;
}

export async function captureIdea(input: z.input<typeof captureSchema>): Promise<CaptureResult> {
  const t = await getT();
  const parsed = captureSchema.safeParse(input);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const { projectId, text, rubricId } = parsed.data;

  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };

  const { data: member } = await supabase
    .from("project_members")
    .select("role")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!member || member.role === "reviewer") return { error: t("You can review posts in this brand, but not add them.") };

  let channelId: string | null = null;
  if (rubricId) {
    const { data: rubric } = await supabase
      .from("rubrics")
      .select("channel_id")
      .eq("id", rubricId)
      .eq("project_id", projectId)
      .eq("active", true)
      .maybeSingle();
    if (!rubric) return { error: t("That rubric isn't available any more. Pick another.") };
    channelId = rubric.channel_id;
  }

  const { data: item, error } = await supabase
    .from("content_items")
    .insert({
      project_id: projectId,
      title: titleFrom(text),
      raw_input: text,
      status: "idea",
      source: "team",
      rubric_id: rubricId,
      channel_id: channelId,
      created_by: userId,
    })
    .select("id")
    .single();
  if (error) {
    console.error("captureIdea failed", error);
    return { error: t("Couldn't save. Try again.") };
  }

  revalidateBrand(projectId);
  return { id: item.id };
}

/** Undo a capture: only your own, still-untouched idea. */
export async function undoCapture(itemId: string): Promise<{ error?: string }> {
  const t = await getT();
  if (!z.uuid().safeParse(itemId).success) return { error: t("Nothing to undo.") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };

  const { data, error } = await supabase
    .from("content_items")
    .delete()
    .eq("id", itemId)
    .eq("created_by", userId)
    .eq("status", "idea")
    .select("project_id");
  if (error) {
    console.error("undoCapture failed", error);
    return { error: t("Couldn't undo. Delete it from the plan instead.") };
  }
  if (!data.length) return { error: t("That idea has already moved on, so it wasn't removed.") };

  revalidateBrand(data[0].project_id);
  return {};
}

// ---------------------------------------------------------------------------
// Approve from All brands. Any member may approve (reviewers too); the DB guard enforces the transition.
// ---------------------------------------------------------------------------

export async function approveItem(itemId: string): Promise<{ error?: string }> {
  const t = await getT();
  if (!z.uuid().safeParse(itemId).success) return { error: t("Post not found.") };
  const { supabase, userId } = await session();
  if (!userId) return { error: t(SESSION_EXPIRED) };

  const { data, error } = await supabase
    .from("content_items")
    .update({ status: "approved" })
    .eq("id", itemId)
    .eq("status", "in_review")
    .select("project_id");
  if (error) {
    console.error("approveItem failed", error);
    return { error: t("Couldn't approve. Try again.") };
  }
  if (!data.length) return { error: t("This post is no longer waiting for review.") };

  revalidateBrand(data[0].project_id, itemId);
  return {};
}
