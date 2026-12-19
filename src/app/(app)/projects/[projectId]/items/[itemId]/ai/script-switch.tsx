"use client";

import { ChevronDownIcon, LanguagesIcon } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { UZ_SCRIPT_LABELS, convertUzbek, detectUzScript, type UzScript } from "@/lib/uzbek-script";
import { getGlossaryTerms } from "./ai-actions";

const SCRIPTS: UzScript[] = ["latn", "cyrl", "latn2026"];
const HINTS: Record<UzScript, string> = {
  latn: "Current Latin: oʻ, gʻ, sh, ch",
  cyrl: "Кирилл ёзуви",
  latn2026: "New Latin (from 22 Apr 2027): ö, ğ, ş, ç",
};

/**
 * Uzbek script switch for the editor toolbar: Lotin · Кирилл · 2026. Converts in code (no AI call),
 * shows a preview first, and keeps [slots], links, @handles, #hashtags, emoji and Library glossary terms.
 * The current script is detected from `value`.
 */
export function ScriptSwitch({
  projectId,
  value,
  onConvert,
  disabled,
}: {
  projectId: string;
  value: string;
  onConvert: (next: string, script: UzScript) => void;
  disabled?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<UzScript | null>(null);
  const [keep, setKeep] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startTransition] = useTransition();
  const current = detectUzScript(value);

  const preview = useMemo(
    () => (target && keep ? convertUzbek(value, { from: current, to: target, keep }) : null),
    [target, keep, value, current],
  );

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return setTarget(null);
    if (keep) return;
    setError(null);
    startTransition(async () => {
      const res = await getGlossaryTerms(projectId);
      if (res.error) setError(res.error);
      else setKeep(res.terms ?? []);
    });
  }

  function apply() {
    if (!target || preview === null) return;
    onConvert(preview, target);
    setOpen(false);
    setTarget(null);
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={<Button type="button" variant="outline" size="sm" disabled={disabled || !value.trim()} aria-label={t("Uzbek script")} />}
      >
        <LanguagesIcon />
        {UZ_SCRIPT_LABELS[current]}
        <ChevronDownIcon />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-96 max-w-[calc(100vw-2rem)] gap-3 p-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground">{t("Convert the post to")}</p>
          <div role="radiogroup" aria-label={t("Uzbek script")} className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
            {SCRIPTS.map((script) => {
              const selected = (target ?? current) === script;
              return (
                <button
                  key={script}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  title={t(HINTS[script])}
                  onClick={() => setTarget(script === current ? null : script)}
                  className={cn(
                    "cursor-pointer rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
                    selected ? "bg-card shadow-sm" : "text-muted-foreground hover:bg-card/60",
                  )}
                >
                  {UZ_SCRIPT_LABELS[script]}
                  {script === current ? <span className="sr-only"> ({t("current")})</span> : null}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{t(HINTS[target ?? current])}</p>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : target === null ? (
          <p className="text-sm text-muted-foreground">
            {t(
              "The post is in {script}. Pick another script to see a preview. Links, @handles, #hashtags, [slots] and glossary terms stay as they are.",
              { script: UZ_SCRIPT_LABELS[current] },
            )}
          </p>
        ) : preview === null ? (
          <p className="text-sm text-muted-foreground" aria-busy={loading}>
            {t("Loading the glossary…")}
          </p>
        ) : (
          <>
            <div
              aria-label={t("Preview")}
              className="max-h-64 overflow-y-auto overscroll-contain rounded-lg border bg-card p-2.5 text-[13.5px] leading-relaxed break-words whitespace-pre-wrap"
            >
              {preview}
            </div>
            <p className="text-xs text-muted-foreground">{t("Check loanwords before publishing: some (like ts/s or e/э) can need a fix by hand.")}</p>
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => setTarget(null)}>
                {t("Cancel")}
              </Button>
              <Button type="button" size="sm" onClick={apply}>
                {t("Convert to {script}", { script: UZ_SCRIPT_LABELS[target] })}
              </Button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
