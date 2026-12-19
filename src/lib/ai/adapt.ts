import "server-only";
import { GOAL_LABELS, LANGUAGE_LABELS, PLATFORMS } from "@/lib/constants";
import {
  PLATFORM_WRITING_SPECS,
  YOUTUBE_TAGS_TOTAL_MAX,
  YOUTUBE_THUMBNAIL_WORDS_MAX,
  YOUTUBE_TITLE_MAX,
  youtubeTagsLength,
  type YoutubeFields,
} from "@/lib/platform-specs";
import type { Database } from "@/lib/supabase/database.types";
import type { BrandContext } from "@/lib/ai/draft-options";

// The one "adapt" prompt: the editor's Adapt (items/[itemId]/actions.ts adaptItem, saves child posts) and the
// composer's "Adapt with AI" (new-post-actions.ts, fills custom texts before anything is saved) both use it.
// The brand context itself goes to generate() as the cached `context` (context.text), not into this prompt.

type Tables = Database["public"]["Tables"];
export type AdaptTarget = Pick<Tables["channels"]["Row"], "id" | "platform" | "name" | "handle" | "language" | "role" | "instructions">;

export function adaptPrompt({
  context,
  title,
  notes,
  body,
  channelId,
  rubricId,
  targets,
}: {
  context: BrandContext;
  title: string;
  notes: string | null;
  body: string;
  /** The original's channel (null: none yet). */
  channelId: string | null;
  rubricId: string | null;
  targets: AdaptTarget[];
}) {
  const originalChannel = context.channels.find((c) => c.id === channelId);
  const rubric = context.rubrics.find((r) => r.id === rubricId);
  return `<original>
Title: ${title}
Channel: ${originalChannel ? `${originalChannel.name} (${PLATFORMS[originalChannel.platform].label}, ${LANGUAGE_LABELS[originalChannel.language]})` : "none"}
Rubric: ${rubric ? `${rubric.name} (${GOAL_LABELS[rubric.goal]}). ${rubric.description ?? ""}` : "none"}
---
${body}
</original>

<raw_notes>
${notes?.trim() || "(none)"}
</raw_notes>

<channels_to_write>
${targets
  .map(
    (c) => `<channel id="${c.id}">
Name: ${c.name}${c.handle ? ` (${c.handle})` : ""}
Platform: ${PLATFORMS[c.platform].label}
Language: ${LANGUAGE_LABELS[c.language]}
Role: ${c.role ?? "(not set)"}
Platform spec:
${PLATFORM_WRITING_SPECS[c.platform].map((l) => `- ${l}`).join("\n")}
How to write here: ${c.instructions?.trim() || "(no extra instructions)"}
</channel>`,
  )
  .join("\n")}
</channels_to_write>

Write one version per channel.`;
}

/** Clamp the AI's YouTube extras to the platform spec, so what's stored always validates. */
export function clampYoutube(raw: { title: string; tags: string[]; thumbnail_brief: { subject: string; text: string; emotion: string } }): YoutubeFields {
  const tags: string[] = [];
  for (const tag of raw.tags.map((t) => t.replace(/^#/, "").trim().slice(0, 100)).filter(Boolean)) {
    if (youtubeTagsLength([...tags, tag]) > YOUTUBE_TAGS_TOTAL_MAX) break;
    if (!tags.includes(tag)) tags.push(tag);
  }
  return {
    title: raw.title.replace(/[<>]/g, "").trim().slice(0, YOUTUBE_TITLE_MAX),
    tags,
    thumbnail_brief: {
      subject: raw.thumbnail_brief.subject.trim().slice(0, 200),
      text: raw.thumbnail_brief.text.trim().split(/\s+/).slice(0, YOUTUBE_THUMBNAIL_WORDS_MAX).join(" ").slice(0, 60),
      emotion: raw.thumbnail_brief.emotion.trim().slice(0, 60),
    },
  };
}

/** YouTube descriptions can't hold "<" or ">". */
export function cleanAdaptedBody(platform: AdaptTarget["platform"], body: string) {
  return platform === "youtube" ? body.replace(/[<>]/g, "") : body;
}
