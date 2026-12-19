"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

// Choices for the sidebar's New post dialog, loaded when it opens. Saving goes through
// plan/actions.ts createItem, the same action as Plan's quick add.

type Tables = Database["public"]["Tables"];
export type NewPostOptions = {
  rubrics: Pick<Tables["rubrics"]["Row"], "id" | "name" | "color" | "channel_id">[];
  channels: Pick<Tables["channels"]["Row"], "id" | "name" | "platform">[];
};

export async function newPostOptions(projectId: string): Promise<NewPostOptions> {
  const pid = z.string().uuid().parse(projectId);
  const supabase = await createClient();
  const [rubrics, channels] = await Promise.all([
    supabase.from("rubrics").select("id, name, color, channel_id").eq("project_id", pid).eq("active", true).order("created_at"),
    supabase.from("channels").select("id, name, platform").eq("project_id", pid).order("created_at"),
  ]);
  if (rubrics.error) throw new Error(rubrics.error.message);
  if (channels.error) throw new Error(channels.error.message);
  return { rubrics: rubrics.data, channels: channels.data };
}
