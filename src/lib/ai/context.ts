import "server-only";
import { FORMAT_LABELS, GOAL_LABELS, LANGUAGE_LABELS, PLATFORMS, PROJECT_TYPE_LABELS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

// The same brand context goes into every AI call: brain, rules, voice samples, channels and rubrics.
export async function loadBrandContext(projectId: string) {
  const supabase = await createClient();
  const [project, profile, rules, channels, rubrics] = await Promise.all([
    supabase.from("projects").select("id, name, type").eq("id", projectId).single(),
    supabase.from("brand_profiles").select("*").eq("project_id", projectId).single(),
    supabase.from("brand_rules").select("kind, text").eq("project_id", projectId).eq("status", "active"),
    supabase.from("channels").select("id, platform, name, handle, language, role").eq("project_id", projectId),
    supabase.from("rubrics").select("id, name, goal, format, per_month, description, channel_id, active").eq("project_id", projectId),
  ]);
  for (const res of [project, profile, rules, channels, rubrics]) {
    if (res.error) throw new Error(res.error.message);
  }
  const p = profile.data!;

  const lines = [
    `Brand: ${project.data!.name} (${PROJECT_TYPE_LABELS[project.data!.type]})`,
    p.message && `Message: ${p.message}`,
    p.essence && `Essence: ${p.essence}`,
    p.character && `Tone of voice: ${p.character}`,
    p.usp && `What makes it different: ${p.usp}`,
    p.values.length > 0 && `Values: ${p.values.join("; ")}`,
    p.attributes && `Attributes: ${p.attributes}`,
    `Audience: ${[p.audience_demographics, p.audience_psychographics].filter(Boolean).join(" ")}`,
    p.audience_pains && `Audience pains: ${p.audience_pains}`,
    p.audience_goals && `Audience goals: ${p.audience_goals}`,
    p.main_goal && `Main content goal: ${p.main_goal}`,
    p.kpi && `Key number: ${p.kpi}`,
    p.publishing_rhythm && `Publishing rhythm: ${p.publishing_rhythm}`,
    `Content languages: ${p.languages.map((l) => LANGUAGE_LABELS[l]).join(", ")}`,
  ].filter(Boolean);

  const ruleLines = rules.data!.map((r) => `- [${r.kind}] ${r.text}`);
  const channelLines = channels.data!.map(
    (c) => `- ${c.name} (${PLATFORMS[c.platform].label}${c.handle ? `, ${c.handle}` : ""}, ${LANGUAGE_LABELS[c.language]})${c.role ? `: ${c.role}` : ""}`,
  );
  const rubricLines = rubrics.data!
    .filter((r) => r.active)
    .map((r) => `- ${r.name}: ${GOAL_LABELS[r.goal]}, ${FORMAT_LABELS[r.format]}, ${r.per_month}/month. ${r.description ?? ""}`);

  const text = `<brand_brain>
${lines.join("\n")}
</brand_brain>

<rules>
${ruleLines.join("\n") || "(none yet)"}
</rules>

<voice_samples>
${p.voice_samples.map((s, i) => `--- sample ${i + 1}\n${s}`).join("\n") || "(none yet)"}
</voice_samples>

<channels>
${channelLines.join("\n") || "(none yet)"}
</channels>

<rubrics>
${rubricLines.join("\n") || "(none yet)"}
</rubrics>`;

  return {
    text,
    project: project.data!,
    profile: p,
    channels: channels.data!,
    rubrics: rubrics.data!,
    onboarded: Boolean(p.onboarding_path),
  };
}
