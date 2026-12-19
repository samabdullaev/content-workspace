"use server";

import { revalidatePath } from "next/cache";
import { revalidateBrandSettings } from "./revalidate";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

type Result = { error?: string; message?: string };

const uuid = z.string().uuid();
const changesSchema = z
  .object({
    enabled: z.boolean().optional(),
    weekly_budget_actions: z.number().int().min(0).max(40).optional(),
  })
  .refine((v) => v.enabled !== undefined || v.weekly_budget_actions !== undefined, "Nothing to change.");

function refresh(projectId: string) {
  revalidateBrandSettings(projectId);
  revalidatePath(`/projects/${projectId}/plan`);
}

/** On/off and weekly budget. RLS + column grants: owners/editors, these two columns only. */
export async function updateAutopilot(projectId: string, changes: z.input<typeof changesSchema>): Promise<Result> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success) return { error: t("Invalid brand.") };
  const parsed = changesSchema.safeParse(changes);
  if (!parsed.success) return { error: t(parsed.error.issues[0]?.message ?? "") };
  const supabase = await createClient();
  const { data, error } = await supabase.from("brand_autopilot").update(parsed.data).eq("project_id", projectId).select("project_id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: t("Only owners and editors can change Autopilot.") };
  refresh(projectId);
  return {};
}

const OUTCOMES: Record<string, Result> = {
  queued: { message: "Autopilot is running. Results show here in a few minutes." },
  running: { error: "Autopilot is already running for this brand." },
  too_soon: { error: "Autopilot ran on request less than an hour ago. Try again later." },
  disabled: { error: "Turn Autopilot on first." },
};

/** "Run now": the database checks access and the hourly limit, then calls the cron route for this brand. */
export async function runAutopilotNow(projectId: string): Promise<Result> {
  const t = await getT();
  if (!uuid.safeParse(projectId).success) return { error: t("Invalid brand.") };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_autopilot_run", { p_project_id: projectId });
  if (error) return { error: error.code === "42501" ? t("Only owners and editors can run Autopilot.") : error.message };
  refresh(projectId);
  const outcome = OUTCOMES[data];
  if (!outcome) return { error: t("Couldn't start Autopilot.") };
  return { error: outcome.error && t(outcome.error), message: outcome.message && t(outcome.message) };
}
