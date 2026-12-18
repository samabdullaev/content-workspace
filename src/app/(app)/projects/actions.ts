"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type CreateProjectState = { error?: string; ok?: boolean };

const schema = z.object({
  name: z.string().trim().min(1, "Give the project a name.").max(80),
  type: z.enum(Constants.public.Enums.project_type),
});

export async function createProject(
  _: CreateProjectState,
  formData: FormData,
): Promise<CreateProjectState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: "Your session expired. Sign in again." };

  const { error } = await supabase
    .from("projects")
    .insert({ name: parsed.data.name, type: parsed.data.type, owner_id: userId });
  if (error) return { error: error.message };

  revalidatePath("/projects");
  return { ok: true };
}
