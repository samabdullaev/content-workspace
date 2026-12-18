"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const idSchema = z.string().uuid();

export type PaletteItem = { id: string; title: string; status: string; planned_for: string | null };

// Title search for the ⌘K palette. RLS limits rows to brands the user belongs to.
export async function searchPosts(projectId: string, query: string): Promise<PaletteItem[]> {
  const pid = idSchema.parse(projectId);
  const q = z.string().trim().max(100).parse(query);
  const supabase = await createClient();
  let request = supabase
    .from("content_items")
    .select("id, title, status, planned_for")
    .eq("project_id", pid)
    .eq("is_suggestion", false)
    .neq("status", "archived")
    .order("planned_for", { ascending: false, nullsFirst: false })
    .limit(8);
  // Escape LIKE wildcards so the query is matched literally.
  if (q) request = request.ilike("title", `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  const { data, error } = await request;
  if (error) throw new Error(error.message);
  return data;
}

// "New post" from anywhere: creates an idea and returns its id so the palette can open it.
export async function quickCreatePost(projectId: string, title: string): Promise<{ id?: string; error?: string }> {
  const pid = idSchema.parse(projectId);
  const parsed = z.string().trim().min(1).max(200).safeParse(title);
  if (!parsed.success) return { error: "Give the post a title." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("content_items")
    .insert({ project_id: pid, title: parsed.data, status: "idea" })
    .select("id")
    .single();
  if (error) return { error: error.code === "42501" ? "Only owners and editors can add posts." : "Couldn't add the post. Try again." };
  revalidatePath(`/projects/${pid}/plan`);
  revalidatePath(`/projects/${pid}/home`);
  return { id: data.id };
}
