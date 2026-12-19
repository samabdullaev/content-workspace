"use client";

import { BoldIcon, EyeOffIcon, ItalicIcon, LinkIcon, StrikethroughIcon, TextQuoteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  { kind: "bold", label: "Bold", keys: "⌘B", Icon: BoldIcon },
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
  return (
    <div role="toolbar" aria-label="Formatting" className="flex items-center gap-0.5">
      {TOOLS.map(({ kind, label, keys, Icon }) => (
        <Tooltip key={kind}>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={label}
                // Keep the selection in the text field while clicking.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => formatField(document.getElementById(fieldId) as HTMLTextAreaElement | null, kind, onChange)}
              />
            }
          >
            <Icon />
          </TooltipTrigger>
          <TooltipContent>
            {label}
            {keys ? <span className="ml-1.5 opacity-70">{keys}</span> : null}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
