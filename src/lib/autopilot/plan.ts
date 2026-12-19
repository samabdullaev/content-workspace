import "server-only";
import { generate, type Payer } from "@/lib/ai/client";
import type { BrandContext } from "@/lib/ai/draft-options";
import { planSchema } from "@/lib/ai/prompts/plan";
import type { Db } from "@/lib/supabase/admin";
import { AUTOPILOT_PLAN_SYSTEM } from "./prompts";
import { signalsForPrompt } from "./signals";
import { AHEAD_DAYS, BACK_DAYS, MAX_IDEAS, rubricNeed, spread } from "./slots";
import { addDays, weekday, type SignalsRow } from "./types";

// Plan ahead: keep the next 14 days filled to each active rubric's cadence, on the channel's posting days.
// Code decides how many posts and which days (all arithmetic here); Claude only writes the ideas.
// New posts are suggestions (is_suggestion = true) the user accepts or skips; existing posts are never touched.

type Slot = { ref: string; rubricId: string; rubricName: string; channelId: string | null; date: string };

export type PlanOutcome = { planned: number; slots: number; note?: string };

export async function planAhead({
  db,
  projectId,
  context,
  signals,
  today,
  payer,
}: {
  db: Db;
  projectId: string;
  context: BrandContext;
  signals: SignalsRow | null;
  today: string;
  payer: Payer;
}): Promise<PlanOutcome> {
  const rubrics = context.rubrics.filter((r) => r.active && r.per_month > 0);
  if (rubrics.length === 0) return { planned: 0, slots: 0, note: "No active rubrics to plan from." };

  const [items, slotsRes, nearby] = await Promise.all([
    db
      .from("content_items")
      .select("rubric_id, channel_id, planned_for")
      .eq("project_id", projectId)
      .neq("status", "archived")
      .gte("planned_for", addDays(today, -BACK_DAYS))
      .lte("planned_for", addDays(today, AHEAD_DAYS - 1)),
    db.from("channel_slots").select("channel_id, weekday").eq("project_id", projectId),
    db
      .from("content_items")
      .select("title, planned_for")
      .eq("project_id", projectId)
      .neq("status", "archived")
      .gte("planned_for", addDays(today, -30))
      .lte("planned_for", addDays(today, 30))
      .order("planned_for")
      .limit(80),
  ]);
  for (const r of [items, slotsRes, nearby]) if (r.error) throw new Error(r.error.message);

  const countByRubric = new Map<string, number>();
  const occupied = new Set<string>();
  for (const i of items.data!) {
    if (i.rubric_id) countByRubric.set(i.rubric_id, (countByRubric.get(i.rubric_id) ?? 0) + 1);
    if (i.planned_for) occupied.add(`${i.channel_id ?? "-"}|${i.planned_for}`);
  }
  const postingDays = new Map<string, Set<number>>();
  for (const s of slotsRes.data!) postingDays.set(s.channel_id, (postingDays.get(s.channel_id) ?? new Set()).add(s.weekday));

  // From tomorrow: a post for today is too late to plan and draft.
  const days = Array.from({ length: AHEAD_DAYS - 1 }, (_, i) => addDays(today, i + 1));
  const slots: Slot[] = [];
  for (const rubric of rubrics) {
    const need = Math.min(rubricNeed(rubric.per_month, countByRubric.get(rubric.id) ?? 0), MAX_IDEAS - slots.length);
    if (need <= 0) continue;
    const key = rubric.channel_id ?? "-";
    const free = days.filter((d) => !occupied.has(`${key}|${d}`));
    const allowed = rubric.channel_id ? postingDays.get(rubric.channel_id) : undefined;
    const onPostingDays = allowed ? free.filter((d) => allowed.has(weekday(d))) : free;
    const picks = spread(onPostingDays.length >= need ? onPostingDays : free, need);
    for (const date of picks) {
      occupied.add(`${key}|${date}`);
      slots.push({ ref: `S${slots.length + 1}`, rubricId: rubric.id, rubricName: rubric.name, channelId: rubric.channel_id, date });
    }
  }
  if (slots.length === 0) return { planned: 0, slots: 0, note: "The next two weeks are already planned." };

  const result = await generate({
    ...payer,
    action: "plan_ahead",
    projectId,
    system: AUTOPILOT_PLAN_SYSTEM,
    context: context.text,
    prompt: `<existing_items>
${nearby.data!.map((e) => `- ${e.planned_for}: ${e.title}`).join("\n") || "(none)"}
</existing_items>

${signalsForPrompt(signals)}

<slots>
${slots.map((s) => `- ${s.date} (${new Date(`${s.date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })}): rubric "${s.rubricName}"`).join("\n")}
</slots>

Write one idea for each slot.`,
    schema: planSchema,
  });

  // Each idea fills one open slot: same rubric and day first, else the rubric's next open slot.
  const open = [...slots];
  const take = (pred: (s: Slot) => boolean) => {
    const i = open.findIndex(pred);
    return i === -1 ? null : open.splice(i, 1)[0];
  };
  const channelLanguage = new Map(context.channels.map((c) => [c.id, c.language]));
  const fallbackLanguage = context.profile.languages[0] ?? "en";
  const rows = result.ideas.flatMap((idea) => {
    const name = idea.rubric_name.trim().toLowerCase();
    const slot = take((s) => s.rubricName.toLowerCase() === name && s.date === idea.planned_for) ?? take((s) => s.rubricName.toLowerCase() === name);
    if (!slot || !idea.title.trim()) return [];
    return [
      {
        project_id: projectId,
        rubric_id: slot.rubricId,
        channel_id: slot.channelId,
        title: idea.title.trim().slice(0, 200),
        raw_input: idea.angle.slice(0, 20_000),
        planned_for: slot.date,
        language: (slot.channelId && channelLanguage.get(slot.channelId)) || fallbackLanguage,
        source: "ai_plan" as const,
        is_suggestion: true,
        created_by: null,
      },
    ];
  });
  if (rows.length > 0) {
    const { error } = await db.from("content_items").insert(rows);
    if (error) throw new Error(error.message);
  }
  return { planned: rows.length, slots: slots.length };
}
