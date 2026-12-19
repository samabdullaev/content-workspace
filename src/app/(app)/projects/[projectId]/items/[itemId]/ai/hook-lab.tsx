"use client";

import { RefreshCwIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ENDING_TYPE_LABELS, HOOK_TYPE_LABELS, type EndingType, type HookType } from "@/lib/hook-types";
import { generateHooks, saveHeadlineType, type EndingOption, type HookOption } from "./ai-actions";
import { replaceEnding, replaceOpening } from "./text-utils";

export type HookPick = { kind: "opening"; type: HookType; text: string } | { kind: "ending"; type: EndingType; text: string };

/**
 * Hook lab: 5 openings and 3 endings for the current text, each tagged with its type (one AI action).
 * Picking an opening replaces the first line and saves content_items.headline_type; picking an ending
 * replaces the last line. The editor owns the body: `onPick` gets the next body to set and autosave.
 */
export function HookLab({
  projectId,
  itemId,
  body,
  onPick,
  disabled,
}: {
  projectId: string;
  itemId: string;
  body: string;
  onPick: (nextBody: string, pick: HookPick) => void;
  disabled?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ openings: HookOption[]; endings: EndingOption[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startTransition] = useTransition();

  function write() {
    setError(null);
    startTransition(async () => {
      const res = await generateHooks(projectId, itemId, body);
      if (res.error) return setError(res.error);
      setResult({ openings: res.openings ?? [], endings: res.endings ?? [] });
    });
  }

  function pickOpening(option: HookOption) {
    onPick(replaceOpening(body, option.text), { kind: "opening", type: option.type, text: option.text });
    setOpen(false);
    startTransition(async () => {
      // The popover is closed by now, so a failure shows as a toast.
      const res = await saveHeadlineType(projectId, itemId, option.type);
      if (res.error) toast.error(t("Couldn't save the hook type: {error}", { error: res.error }));
    });
  }

  function pickEnding(option: EndingOption) {
    onPick(replaceEnding(body, option.text), { kind: "ending", type: option.type, text: option.text });
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button type="button" variant="outline" size="sm" disabled={disabled || !body.trim()} />}>
        <AiMark className="size-4" />
        {t("Hooks")}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[28rem] max-w-[calc(100vw-2rem)] gap-3 p-3">
        <div className="flex items-center gap-2">
          <p className="flex-1 text-sm font-semibold">{t("Openings and endings")}</p>
          {result ? (
            <Button type="button" size="xs" variant="ghost" disabled={loading} onClick={write}>
              <RefreshCwIcon />
              {loading ? t("Writing…") : t("New set")}
            </Button>
          ) : null}
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {!result ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">
              {t("Five different first lines and three endings for this post, in your voice. Nothing changes until you pick one. Uses 1 credit.")}
            </p>
            <Button type="button" size="sm" className="self-start" disabled={loading} onClick={write}>
              <AiMark className="size-4" />
              {loading ? t("Writing hooks…") : t("Write hooks")}
            </Button>
          </div>
        ) : (
          <div className="flex max-h-[26rem] flex-col gap-3 overflow-y-auto overscroll-contain" aria-busy={loading}>
            <section aria-label={t("Openings")} className="flex flex-col gap-1">
              <p className="px-1 text-xs font-medium text-muted-foreground">{t("Replace the first line")}</p>
              {result.openings.map((o) => (
                <button
                  key={o.type}
                  type="button"
                  onClick={() => pickOpening(o)}
                  className="flex cursor-pointer flex-col gap-1 rounded-lg border bg-card px-2.5 py-2 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <span className="w-fit rounded-full bg-[#efeafe] px-2 py-0.5 text-[11px] font-medium text-[#5b3fc4]" title={t(HOOK_TYPE_LABELS[o.type].hint)}>
                    {t(HOOK_TYPE_LABELS[o.type].label)}
                  </span>
                  <span className="text-sm break-words">{o.text}</span>
                  {o.why ? <span className="text-xs text-muted-foreground">{o.why}</span> : null}
                </button>
              ))}
            </section>
            {result.endings.length > 0 ? (
              <section aria-label={t("Endings")} className="flex flex-col gap-1">
                <p className="px-1 text-xs font-medium text-muted-foreground">{t("Replace the last line")}</p>
                {result.endings.map((e) => (
                  <button
                    key={e.type}
                    type="button"
                    onClick={() => pickEnding(e)}
                    className="flex cursor-pointer flex-col gap-1 rounded-lg border bg-card px-2.5 py-2 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                  >
                    <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {t(ENDING_TYPE_LABELS[e.type])}
                    </span>
                    <span className="text-sm break-words">{e.text}</span>
                  </button>
                ))}
              </section>
            ) : null}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
