"use client";

import { BoldIcon, EyeOffIcon, ItalicIcon, LinkIcon, SmileIcon, StrikethroughIcon, TextQuoteIcon } from "lucide-react";
import { useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Wraps the selection in the post text field with Postbrain's markup (src/lib/telegram-format.ts).
// The field keeps showing the markers; the preview renders them.

export type FormatKind = "bold" | "italic" | "strike" | "spoiler" | "link" | "quote";
type Edit = { value: string; start: number; end: number };

const WRAP: Record<"bold" | "italic" | "strike" | "spoiler", string> = { bold: "**", italic: "*", strike: "~~", spoiler: "||" };

/** Pure text edit: returns the new value and the selection to restore. Toggles off when already wrapped. */
export function applyFormat(value: string, start: number, end: number, kind: FormatKind): Edit {
  if (kind === "quote") {
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const nextBreak = value.indexOf("\n", Math.max(end - (end > start && value[end - 1] === "\n" ? 1 : 0), start));
    const lineEnd = nextBreak === -1 ? value.length : nextBreak;
    const lines = value.slice(lineStart, lineEnd).split("\n");
    const quoted = lines.every((l) => /^> ?/.test(l));
    const next = lines.map((l) => (quoted ? l.replace(/^> ?/, "") : `> ${l}`)).join("\n");
    return { value: value.slice(0, lineStart) + next + value.slice(lineEnd), start: lineStart, end: lineStart + next.length };
  }

  // Markers must hug the words, so spaces at the edges of the selection stay outside.
  let from = start;
  let to = end;
  while (from < to && /\s/.test(value[from])) from++;
  while (to > from && /\s/.test(value[to - 1])) to--;
  const selected = value.slice(from, to);

  if (kind === "link") {
    const label = selected || "link text";
    const inserted = `[${label}](https://)`;
    const next = value.slice(0, from) + inserted + value.slice(to);
    // With a label, select the address to type over; without one, select the placeholder label.
    return selected
      ? { value: next, start: from + label.length + 3, end: from + inserted.length - 1 }
      : { value: next, start: from + 1, end: from + 1 + label.length };
  }

  const mark = WRAP[kind];
  const wrapped = value.slice(from - mark.length, from) === mark && value.slice(to, to + mark.length) === mark;
  // "*" alone must not unwrap the inside of "**bold**".
  const reallyWrapped = wrapped && !(mark === "*" && value[from - 2] === "*" && value[to + 1] === "*");
  if (reallyWrapped && selected) {
    const next = value.slice(0, from - mark.length) + selected + value.slice(to + mark.length);
    return { value: next, start: from - mark.length, end: to - mark.length };
  }
  const next = value.slice(0, from) + mark + selected + mark + value.slice(to);
  return { value: next, start: from + mark.length, end: to + mark.length };
}

const TOOLS: { kind: FormatKind; label: string; keys?: string; Icon: typeof BoldIcon }[] = [
  { kind: "bold", label: "Bold text", keys: "⌘B", Icon: BoldIcon },
  { kind: "italic", label: "Italic", keys: "⌘I", Icon: ItalicIcon },
  { kind: "strike", label: "Strikethrough", Icon: StrikethroughIcon },
  { kind: "spoiler", label: "Spoiler (hidden until tapped)", Icon: EyeOffIcon },
  { kind: "link", label: "Link: select words, then type the address", Icon: LinkIcon },
  { kind: "quote", label: "Quote", Icon: TextQuoteIcon },
];

/** Applies a format to a textarea and hands the new text to the editor (which saves it). */
export function formatField(field: HTMLTextAreaElement | null, kind: FormatKind, onChange: (value: string) => void) {
  if (!field) return;
  const edit = applyFormat(field.value, field.selectionStart, field.selectionEnd, kind);
  onChange(edit.value);
  requestAnimationFrame(() => {
    field.focus({ preventScroll: true });
    field.setSelectionRange(edit.start, edit.end);
  });
}

/** Pure text edit: puts text at the caret (replacing any selection) and puts the caret after it. */
export function insertAt(value: string, start: number, end: number, text: string): Edit {
  const next = value.slice(0, start) + text + value.slice(end);
  return { value: next, start: start + text.length, end: start + text.length };
}

/** Inserts text into a textarea at its caret and hands the new text to the editor (which saves it). */
export function insertIntoField(field: HTMLTextAreaElement | null, text: string, onChange: (value: string) => void) {
  if (!field) return;
  const edit = insertAt(field.value, field.selectionStart, field.selectionEnd, text);
  onChange(edit.value);
  requestAnimationFrame(() => {
    field.focus({ preventScroll: true });
    field.setSelectionRange(edit.start, edit.end);
  });
}

// ~80 emoji that Uzbek and English Telegram channels actually use: announcements, events, places, CTAs.
const EMOJI: { group: string; items: string[] }[] = [
  { group: "Announce", items: ["🔥", "⚡️", "🚀", "📣", "📢", "❗️", "‼️", "⚠️", "🆕", "✨", "💥", "🎯", "📌", "🔔", "🆓", "⭐️"] },
  { group: "Events", items: ["🗓", "📅", "🕕", "⏰", "⏳", "📍", "🗺", "🏢", "🎤", "🎟", "🎉", "🎁", "🏆", "🥇", "🤝", "👥"] },
  { group: "Point", items: ["👉", "👇", "👆", "➡️", "⬇️", "🔗", "✅", "☑️", "✔️", "❌", "➕", "🔹", "🔸", "▪️", "1️⃣", "2️⃣"] },
  { group: "Work", items: ["📱", "💻", "🖥", "📊", "📈", "💡", "🧠", "🛠", "📚", "📝", "✍️", "🎓", "💼", "💰", "💳", "📦"] },
  { group: "Feel", items: ["🇺🇿", "❤️", "🙌", "👏", "🙏", "😊", "😍", "🤩", "😎", "🤔", "😅", "😂", "💪", "👍", "🥳", "☕️"] },
];

export function EmojiPicker({ fieldId, onChange }: { fieldId: string; onChange: (value: string) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={t("Emoji")}
                  // Keep the caret where it is in the text field.
                  onMouseDown={(e) => e.preventDefault()}
                />
              }
            />
          }
        >
          <SmileIcon />
        </TooltipTrigger>
        <TooltipContent>{t("Emoji")}</TooltipContent>
      </Tooltip>
      <PopoverContent align="start" className="w-[19.5rem] max-w-[calc(100vw-1rem)] gap-2 p-2" initialFocus={(type) => type === "keyboard"}>
        {EMOJI.map(({ group, items }) => (
          <div key={group} role="group" aria-label={t(group)}>
            <p className="px-1 pb-1 text-[11px] font-medium text-muted-foreground">{t(group)}</p>
            <div className="grid grid-cols-8 gap-0.5">
              {items.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={t("Insert {emoji}", { emoji })}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    insertIntoField(document.getElementById(fieldId) as HTMLTextAreaElement | null, emoji, onChange);
                    setOpen(false);
                  }}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-md text-lg leading-none outline-none hover:bg-foreground/[0.06] focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** ⌘B / ⌘I inside the post field. ⌘K stays with the command palette. */
export function formatShortcut(e: React.KeyboardEvent<HTMLTextAreaElement>, onChange: (value: string) => void) {
  if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
  const kind = e.key.toLowerCase() === "b" ? "bold" : e.key.toLowerCase() === "i" ? "italic" : null;
  if (!kind) return;
  e.preventDefault();
  // ⌘B also toggles the sidebar; inside the post field it means bold.
  e.stopPropagation();
  formatField(e.currentTarget, kind, onChange);
}

export function FormatToolbar({ fieldId, onChange }: { fieldId: string; onChange: (value: string) => void }) {
  const t = useT();
  return (
    <div role="toolbar" aria-label={t("Formatting")} className="flex items-center gap-0.5">
      {TOOLS.map(({ kind, label, keys, Icon }) => (
        <Tooltip key={kind}>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={t(label)}
                // Keep the selection in the text field while clicking.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => formatField(document.getElementById(fieldId) as HTMLTextAreaElement | null, kind, onChange)}
              />
            }
          >
            <Icon />
          </TooltipTrigger>
          <TooltipContent>
            {t(label)}
            {keys ? <span className="ml-1.5 opacity-70">{keys}</span> : null}
          </TooltipContent>
        </Tooltip>
      ))}
      <EmojiPicker fieldId={fieldId} onChange={onChange} />
    </div>
  );
}
