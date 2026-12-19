"use client";

import { WandSparklesIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { proposeRuleFromInstruction, rewriteSelection, type RewriteAlternative, type RewriteInput } from "./ai-actions";
import { wordDiff } from "./text-utils";

type Command = RewriteInput["command"];
const COMMANDS: { command: Exclude<Command, "custom">; label: string }[] = [
  { command: "shorter", label: "Shorter" },
  { command: "punchier", label: "Punchier" },
  { command: "warmer", label: "Warmer" },
  { command: "simpler", label: "Simpler" },
  { command: "fix_uzbek", label: "Fix Uzbek" },
];

type Range = { start: number; end: number };

function Diff({ before, after }: { before: string; after: string }) {
  return (
    <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
      {wordDiff(before, after).map((part, i) =>
        part.kind === "same" ? (
          <span key={i}>{part.text}</span>
        ) : part.kind === "removed" ? (
          <del key={i} className="rounded bg-[#ffe9ee] px-0.5 text-[#a8264b]">
            {part.text}
          </del>
        ) : (
          <ins key={i} className="rounded bg-[#e5f6ec] px-0.5 text-[#18794e] no-underline">
            {part.text}
          </ins>
        ),
      )}
    </p>
  );
}

/**
 * Rewrites the text selected in the post field (Shorter · Punchier · Warmer · Simpler · Fix Uzbek · Custom),
 * shows a before/after diff, and applies it only on Accept. An accepted custom instruction is offered as a
 * proposed brand rule with the edit as evidence (it then appears in the editor's rule suggestions).
 * Reads the selection from the textarea with id `fieldId` when opened. `onApply` gets the next body and
 * the range the new text occupies, so the editor can set it, autosave and re-select it.
 */
export function RewriteMenu({
  projectId,
  itemId,
  body,
  onApply,
  fieldId = "body",
  disabled,
}: {
  projectId: string;
  itemId: string;
  body: string;
  onApply: (nextBody: string, range: Range) => void;
  fieldId?: string;
  disabled?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<Range | null>(null);
  const [instruction, setInstruction] = useState("");
  const [asked, setAsked] = useState<{ command: Command; instruction?: string } | null>(null);
  const [alternatives, setAlternatives] = useState<RewriteAlternative[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startTransition] = useTransition();

  const selection = range ? body.slice(range.start, range.end) : "";

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    const field = document.getElementById(fieldId) as HTMLTextAreaElement | null;
    const start = field?.selectionStart ?? 0;
    const end = field?.selectionEnd ?? 0;
    setRange(end > start && body.slice(start, end).trim() ? { start, end } : null);
    setAlternatives(null);
    setAsked(null);
    setError(null);
  }

  function run(command: Command) {
    if (!range) return;
    const custom = command === "custom" ? instruction.trim() : undefined;
    if (command === "custom" && !custom) return setError(t("Write what to change."));
    setError(null);
    setAsked({ command, instruction: custom });
    startTransition(async () => {
      const res = await rewriteSelection(projectId, itemId, {
        before: body.slice(0, range.start),
        selection,
        after: body.slice(range.end),
        command,
        instruction: custom,
      });
      if (res.error) {
        setAlternatives(null);
        return setError(res.error);
      }
      setAlternatives(res.alternatives ?? []);
    });
  }

  function accept(alt: RewriteAlternative) {
    if (!range) return;
    // The body may have changed while the AI was writing; only replace the passage if it's still there.
    if (body.slice(range.start, range.end) !== selection) return setError(t("The text changed meanwhile. Select it again."));
    const next = body.slice(0, range.start) + alt.text + body.slice(range.end);
    onApply(next, { start: range.start, end: range.start + alt.text.length });
    setOpen(false);
    if (asked?.command === "custom" && asked.instruction) {
      const ruleText = asked.instruction;
      void proposeRuleFromInstruction(projectId, itemId, { instruction: ruleText, before: selection, after: alt.text }).then((res) => {
        if (res.error) toast.error(t("Couldn't propose the rule: {error}", { error: res.error }));
        else if (res.proposed) toast(t("Proposed as a brand rule"), { description: t("\"{rule}\". Answer it under the post.", { rule: ruleText }) });
      });
    }
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger render={<Button type="button" variant="outline" size="sm" disabled={disabled || !body.trim()} />}>
        <WandSparklesIcon />
        {t("Rewrite")}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[26rem] max-w-[calc(100vw-2rem)] gap-3 p-3">
        {!range ? (
          <p className="text-sm text-muted-foreground">{t("Select a sentence or a paragraph in the post first, then open Rewrite.")}</p>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <p className="text-xs font-medium text-muted-foreground">{t("Rewrite the selected text")}</p>
              <p className="line-clamp-3 rounded-lg bg-muted px-2 py-1.5 text-sm break-words whitespace-pre-wrap">{selection}</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {COMMANDS.map(({ command, label }) => (
                <Button
                  key={command}
                  type="button"
                  size="xs"
                  variant={asked?.command === command ? "secondary" : "outline"}
                  disabled={loading}
                  onClick={() => run(command)}
                >
                  {t(label)}
                </Button>
              ))}
            </div>
            <form
              className="flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                run("custom");
              }}
            >
              <Input
                aria-label={t("Custom instruction")}
                placeholder={t("Custom: less salesy, no exclamation marks…")}
                maxLength={300}
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                className="h-7 text-sm"
              />
              <Button type="submit" size="xs" variant={asked?.command === "custom" ? "secondary" : "outline"} disabled={loading || !instruction.trim()}>
                {t("Go")}
              </Button>
            </form>

            {loading ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
                <AiMark className="size-4" /> {t("Rewriting…")}
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}

            {alternatives && !loading
              ? alternatives.map((alt, i) => (
                  <div key={i} className="flex flex-col gap-2 rounded-lg border bg-card p-2.5">
                    <Diff before={selection} after={alt.text} />
                    <div className="flex items-center gap-2">
                      {alt.what_changed ? <span className="min-w-0 flex-1 text-xs text-muted-foreground">{alt.what_changed}</span> : <span className="flex-1" />}
                      <Button type="button" size="xs" variant="ghost" onClick={() => setAlternatives((list) => list?.filter((a) => a !== alt) ?? null)}>
                        {t("Reject")}
                      </Button>
                      <Button type="button" size="xs" autoFocus={i === 0} onClick={() => accept(alt)}>
                        {t("Accept")}
                      </Button>
                    </div>
                  </div>
                ))
              : null}
            {asked?.command === "custom" && alternatives?.length ? (
              <p className="text-xs text-muted-foreground">{t("Accepting also proposes your instruction as a brand rule, for you to confirm.")}</p>
            ) : null}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
