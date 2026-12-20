import "server-only";
import { FORMAT_LABELS, GOAL_LABELS, LANGUAGE_LABELS, PLATFORMS, PROJECT_TYPE_LABELS } from "@/lib/constants";
import { workingLanguage } from "@/lib/ai/language";
import { INDUSTRY_LABELS, isIndustry } from "@/lib/profile-options";
import { briefForPrompt, loadLatestBrief } from "@/lib/research/brief";
import type { Db } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Reference posts can be long; the newest few are enough to show the style.
const MAX_REFERENCE_POSTS = 6;

// The same brand context goes into every AI call: brain, rules, voice samples, channels, rubrics, the Library
// and the latest market brief. Reads with the signed-in user's session unless server code passes its own client.
export async function loadBrandContext(projectId: string, db?: Db) {
  const supabase = db ?? (await createClient());
  const [project, profile, rules, channels, rubrics, assets, brief] = await Promise.all([
    supabase.from("projects").select("id, name, type, industry").eq("id", projectId).single(),
    supabase.from("brand_profiles").select("*").eq("project_id", projectId).single(),
    supabase.from("brand_rules").select("kind, text").eq("project_id", projectId).eq("status", "active"),
    supabase.from("channels").select("id, platform, name, handle, language, role").eq("project_id", projectId),
    supabase.from("rubrics").select("id, name, goal, format, per_month, description, channel_id, active").eq("project_id", projectId),
    supabase
      .from("assets")
      .select("kind, name, text_value, channel_id")
      .eq("project_id", projectId)
      .in("kind", ["snippet", "glossary", "reference_post"])
      .not("text_value", "is", null)
      .order("created_at", { ascending: false }),
    loadLatestBrief(projectId, supabase),
  ]);
  for (const res of [project, profile, rules, channels, rubrics, assets]) {
    if (res.error) throw new Error(res.error.message);
  }
  const p = profile.data!;

  const lines = [
    `Brand: ${project.data!.name} (${PROJECT_TYPE_LABELS[project.data!.type]})`,
    isIndustry(project.data!.industry) && `Industry: ${INDUSTRY_LABELS[project.data!.industry]}`,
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
    `Working language (notes for the founder are written in it): ${workingLanguage(p.languages)}`,
  ].filter(Boolean);

  const ruleLines = rules.data!.map((r) => `- [${r.kind}] ${r.text}`);
  const channelLines = channels.data!.map(
    (c) => `- ${c.name} (${PLATFORMS[c.platform].label}${c.handle ? `, ${c.handle}` : ""}, ${LANGUAGE_LABELS[c.language]})${c.role ? `: ${c.role}` : ""}`,
  );
  const rubricLines = rubrics.data!
    .filter((r) => r.active)
    .map((r) => `- ${r.name}: ${GOAL_LABELS[r.goal]}, ${FORMAT_LABELS[r.format]}, ${r.per_month}/month. ${r.description ?? ""}`);

  const channelNames = new Map(channels.data!.map((c) => [c.id, c.name]));
  const library = assets.data!;
  const glossaryLines = library
    .filter((a) => a.kind === "glossary")
    .map((a) => `- ${a.name}${a.text_value && a.text_value !== a.name ? `: ${a.text_value}` : ""}`);
  const referencePosts = library.filter((a) => a.kind === "reference_post").slice(0, MAX_REFERENCE_POSTS);
  const snippetNames = library
    .filter((a) => a.kind === "snippet")
    .map((a) => `- ${a.name}${a.channel_id ? ` (${channelNames.get(a.channel_id) ?? "one channel"} only)` : ""}`);

  // Library sections are added only when they have content, so the base context stays unchanged.
  const librarySections = [
    glossaryLines.length > 0 &&
      `<glossary>
Keep these terms and spellings exactly as written, in every language:
${glossaryLines.join("\n")}
</glossary>`,
    referencePosts.length > 0 &&
      `<reference_posts>
Style reference only, never copy: learn rhythm, structure and tone from these posts. Do not reuse their sentences, facts or wording.
${referencePosts.map((a, i) => `--- reference ${i + 1}: ${a.name}\n${a.text_value}`).join("\n")}
</reference_posts>`,
    snippetNames.length > 0 &&
      `<snippets>
This brand has fixed snippets that code inserts verbatim. Do not write your own header, footer, sign-off or event block; write only the post body.
${snippetNames.join("\n")}
</snippets>`,
    // Market research (newest brief), only when one exists.
    brief && briefForPrompt(brief),
  ].filter(Boolean);

  const brain = `<brand_brain>
${lines.join("\n")}
</brand_brain>`;
  const channelsBlock = `<channels>
${channelLines.join("\n") || "(none yet)"}
</channels>`;
  const rubricsBlock = `<rubrics>
${rubricLines.join("\n") || "(none yet)"}
</rubrics>`;

  const text = `${brain}

<rules>
${ruleLines.join("\n") || "(none yet)"}
</rules>

<voice_samples>
${p.voice_samples.map((s, i) => `--- sample ${i + 1}\n${s}`).join("\n") || "(none yet)"}
</voice_samples>

${channelsBlock}

${rubricsBlock}${librarySections.length > 0 ? `\n\n${librarySections.join("\n\n")}` : ""}`;

  return {
    text,
    /** Who the brand is, where it posts and its series only: for calls that don't write in its voice (the weekly scan). */
    slimText: `${brain}\n\n${channelsBlock}\n\n${rubricsBlock}`,
    project: project.data!,
    profile: p,
    channels: channels.data!,
    rubrics: rubrics.data!,
    onboarded: Boolean(p.onboarding_path),
  };
}
