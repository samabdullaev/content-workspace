"use server";

import { revalidatePath } from "next/cache";
import { revalidateBrandSettings } from "./revalidate";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

type Result = { error?: string; ok?: boolean };

const E = Constants.public.Enums;
const idSchema = z.string().uuid();

async function currentMember(projectId: string) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { supabase, userId: null, role: null } as const;
  const { data } = await supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle();
  return { supabase, userId, role: data?.role ?? null } as const;
}

function revalidateShell(projectId: string) {
  // The sidebar's brand switcher lives in the project layout.
  revalidatePath(`/projects/${projectId}`, "layout");
  revalidatePath("/projects");
  revalidateBrandSettings(projectId);
}

// RLS: owners and editors may update the project (can_edit_project).
export async function renameProject(projectId: string, name: string): Promise<Result> {
  const t = await getT();
  const parsed = z.string().trim().min(1, "Give the brand a name.").max(80, "Keep it under 80 characters.").safeParse(name);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const { supabase } = await currentMember(projectId);
  const { data, error } = await supabase.from("projects").update({ name: parsed.data }).eq("id", projectId).select("id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: t("Only owners and editors can rename the brand.") };
  revalidateShell(projectId);
  return { ok: true };
}

export async function setProjectType(projectId: string, type: string): Promise<Result> {
  const t = await getT();
  const parsed = z.enum(E.project_type).safeParse(type);
  if (!parsed.success) return { error: t("Pick a brand type.") };
  const { supabase } = await currentMember(projectId);
  const { data, error } = await supabase.from("projects").update({ type: parsed.data }).eq("id", projectId).select("id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: t("Only owners and editors can change the brand type.") };
  revalidateShell(projectId);
  return { ok: true };
}

// RLS lets the owner update any member row, including making someone else an owner. The app
// only allows editor ⇄ reviewer on other members; the owner role stays fixed.
export async function setMemberRole(projectId: string, memberId: string, role: string): Promise<Result> {
  const t = await getT();
  if (!idSchema.safeParse(memberId).success) return { error: t("Member not found.") };
  const parsedRole = z.enum(["editor", "reviewer"]).safeParse(role);
  if (!parsedRole.success) return { error: t("Pick Editor or Reviewer.") };
  const me = await currentMember(projectId);
  if (me.role !== "owner") return { error: t("Only the owner can change roles.") };
  if (memberId === me.userId) return { error: t("The owner's role can't change.") };

  const { data, error } = await me.supabase
    .from("project_members")
    .update({ role: parsedRole.data })
    .eq("project_id", projectId)
    .eq("user_id", memberId)
    .neq("role", "owner")
    .select("user_id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: t("Member not found.") };
  revalidateBrandSettings(projectId);
  return { ok: true };
}

export async function removeMember(projectId: string, memberId: string): Promise<Result> {
  const t = await getT();
  if (!idSchema.safeParse(memberId).success) return { error: t("Member not found.") };
  const me = await currentMember(projectId);
  if (me.role !== "owner") return { error: t("Only the owner can remove people.") };
  if (memberId === me.userId) return { error: t("The owner can't be removed.") };

  const { data, error } = await me.supabase
    .from("project_members")
    .delete()
    .eq("project_id", projectId)
    .eq("user_id", memberId)
    .neq("role", "owner")
    .select("user_id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: t("Member not found.") };
  revalidateBrandSettings(projectId);
  return { ok: true };
}

// Owner only (RLS projects_delete). The typed name must match the stored name exactly.
export async function deleteProject(projectId: string, confirmName: string): Promise<Result> {
  const t = await getT();
  const me = await currentMember(projectId);
  if (me.role !== "owner") return { error: t("Only the owner can delete the brand.") };
  const { data: project, error } = await me.supabase.from("projects").select("name").eq("id", projectId).single();
  if (error) return { error: t("Brand not found.") };
  if (String(confirmName ?? "").trim() !== project.name) return { error: t("Type the brand name exactly to confirm.") };

  const { data, error: deleteError } = await me.supabase.from("projects").delete().eq("id", projectId).select("id");
  if (deleteError) return { error: deleteError.message };
  if (data.length === 0) return { error: t("Only the owner can delete the brand.") };
  revalidatePath("/projects");
  redirect("/projects");
}
