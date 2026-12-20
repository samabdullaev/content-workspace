import type { Database } from "@/lib/supabase/database.types";

// Library v0 holds text assets only. File kinds (logo, photo, document…) come with Storage.
export type TextAssetKind = Extract<Database["public"]["Enums"]["asset_kind"], "snippet" | "glossary" | "reference_post">;
export const TEXT_ASSET_KINDS = ["snippet", "glossary", "reference_post"] as const satisfies readonly TextAssetKind[];

export type Asset = {
  id: string;
  kind: TextAssetKind;
  name: string;
  text_value: string;
  channel_id: string | null;
  /** Starred signature: added to every new post on its channel (or all channels) and to AI drafts. Snippets only. */
  auto_append: boolean;
  created_at: string;
};

export type LibraryChannel = {
  id: string;
  name: string;
  platform: Database["public"]["Enums"]["platform"];
};

export const ASSET_COLUMNS = "id, kind, name, text_value, channel_id, auto_append, created_at";

// Limits mirror the assets table checks (name 1–120, text_value ≤ 4000).
export const NAME_MAX = 120;
export const TEXT_MAX = 4000;

// Whole sentences per kind (not "Add " + singular), so each one can be translated as a unit with t().
export const KIND_COPY: Record<
  TextAssetKind,
  {
    label: string;
    add: string;
    addTitle: string;
    editTitle: string;
    added: string;
    deleted: string;
    none: string;
    addFirst: string;
    nameLabel: string;
    namePlaceholder: string;
    textLabel: string;
    textPlaceholder: string;
    empty: string;
  }
> = {
  snippet: {
    label: "Snippets",
    add: "Add snippet",
    addTitle: "Add a snippet",
    editTitle: "Edit snippet",
    added: "Snippet added.",
    deleted: "Snippet deleted",
    none: "No snippets yet.",
    addFirst: "Add your first snippet.",
    nameLabel: "Name",
    namePlaceholder: "Header, Footer, Event block…",
    textLabel: "Text (inserted exactly as written)",
    textPlaceholder: "🇺🇿 Kodchilar Hub - IT Hamjamiyati",
    empty: "Fixed headers, footers and event blocks are part of a channel's identity. Save them once; Postbrain inserts them verbatim, and the AI won't improvise its own. Star one with “Add to every new post” to make it a signature.",
  },
  glossary: {
    label: "Glossary",
    add: "Add term",
    addTitle: "Add a term",
    editTitle: "Edit term",
    added: "Term added.",
    deleted: "Term deleted",
    none: "No glossary yet.",
    addFirst: "Add your first term.",
    nameLabel: "Term (kept exactly as written)",
    namePlaceholder: "Claude Code, meetup, oʻ",
    textLabel: "Note (optional)",
    textPlaceholder: "Keep in English. Use ʻ (U+02BB), never ' or `.",
    empty: "Words the AI must keep as-is: product names, English terms in Uzbek posts, and spellings like ʻ.",
  },
  reference_post: {
    label: "Reference posts",
    add: "Add reference post",
    addTitle: "Add a reference post",
    editTitle: "Edit reference post",
    added: "Reference post added.",
    deleted: "Reference post deleted",
    none: "No reference posts yet.",
    addFirst: "Add your first reference post.",
    nameLabel: "Label",
    namePlaceholder: "Launch post we love, competitor recap…",
    textLabel: "Post text",
    textPlaceholder: "Paste the whole post.",
    empty: "Posts you love, yours or someone else's. The AI studies their rhythm and structure: style only, never copied.",
  },
};

// Snippet name suggestions, from the UZ Telegram research (fixed header, footer, event block).
export const SNIPPET_NAME_SUGGESTIONS = ["Header", "Footer", "Event block"];
