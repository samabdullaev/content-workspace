"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError } from "@/lib/ai/client";
import { runMarketResearch } from "@/lib/ai/research";
import { parseChannelHandle } from "@/lib/onboarding/telegram-preview";
import type { MarketBriefRow } from "@/lib/research/brief";
import { createClient } from "@/lib/supabase/server";

// Market research run, shared by Brand brain → Market and the guided setup's "Market research" step.
// Pages that use it export maxDuration = 300: a run takes up to ~2 minutes.

const MAX_CHANNELS = 5;

const researchInput = z.object({
  projectId: z.uuid(),
  channels: z.array(z.string().trim().max(200)).max(MAX_CHANNELS, `Up to ${MAX_CHANNELS} channels.`),
  notes: z.string().trim().max(2000, "Keep the notes under 2,000 characters."),
});

export type ResearchResult = { error?: string; brief?: MarketBriefRow };

export async function runResearch(input: z.input<typeof researchInput>): Promise<ResearchResult> {
  const parsed = researchInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { projectId, notes } = parsed.data;

  const handles: string[] = [];
  for (const raw of parsed.data.channels.filter(Boolean)) {
    const handle = parseChannelHandle(raw);
    if (!handle) return { error: `"${raw.slice(0, 40)}" isn't a public channel. Use @username or a t.me link.` };
    if (!handles.some((h) => h.toLowerCase() === handle.toLowerCase())) handles.push(handle);
  }

  try {
    // Owners and editors only, checked before any network or AI call; RLS still guards the insert.
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims.sub;
    if (!userId) return { error: "Your session expired. Sign in again." };
    const { data: membership } = await supabase
      .from("project_members")
      .select("role")
      .eq("project_id", projectId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!membership || membership.role === "reviewer") return { error: "Only owners and editors can run market research." };

    const brief = await runMarketResearch(projectId, userId, { handles, notes });
    for (const page of ["brain", "start", "rubrics"]) revalidatePath(`/projects/${projectId}/${page}`);
    return { brief };
  } catch (error) {
    if (error instanceof AiError) return { error: error.message };
    throw error;
  }
}
