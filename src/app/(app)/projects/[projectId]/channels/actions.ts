"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; ok?: boolean };

const channelSchema = z.object({
  platform: z.enum(Constants.public.Enums.platform),
  name: z.string().trim().min(1, "Give the channel a name.").max(80),
  handle: z.string().trim().max(120),
  language: z.enum(Constants.public.Enums.content_language),
  role: z.string().trim().max(200),
});

export async function addChannel(projectId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = channelSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.from("channels").insert({
    project_id: projectId,
    ...parsed.data,
    handle: parsed.data.handle || null,
    role: parsed.data.role || null,
  });
  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/channels`);
  return { ok: true };
}

export async function deleteChannel(projectId: string, channelId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("channels").delete().eq("id", channelId).eq("project_id", projectId);
  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${projectId}/channels`);
}
