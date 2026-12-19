"use client";

import { ChevronDownIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { OPTION_STYLES, type Option } from "./editor-utils";
import { Kbd, TelegramBubble } from "./telegram-bubble";
import { TelegramRichText } from "./telegram-rich-text";

type CardsProps = {
  options: Option[];
  focused: number;
  onFocus: (index: number) => void;
  onUse: (option: Option) => void;
  usePending: boolean;
  channelName: string;
};

/**
 * Three drafts side by side as Telegram posts (one at a time when the column is narrow).
 * "Use this" is always visible; hover only darkens the border.
 */
export function DraftCards({ options, focused, onFocus, onUse, usePending, channelName }: CardsProps) {
  const t = useT();
  return (
    <div className="@container">
      <div role="tablist" aria-label={t("Drafts")} className="mb-2 flex gap-1 @3xl:hidden">
        {options.map((option, i) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={i === focused}
            onClick={() => onFocus(i)}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium",
              i === focused ? "border-foreground bg-foreground text-background" : "bg-card hover:border-foreground/40",
            )}
          >
            {t(OPTION_STYLES[option.label].label)}
          </button>
        ))}
      </div>
      <div className="grid items-stretch gap-3 @3xl:grid-cols-3">
        {options.map((option, i) => {
          const style = OPTION_STYLES[option.label];
          const isFocused = i === focused;
          return (
            <article
              key={option.id}
              aria-label={t("{draft} draft", { draft: t(style.label) })}
              onClick={() => onFocus(i)}
              className={cn(
                "flex cursor-pointer flex-col gap-3 rounded-2xl border bg-card p-3 transition-colors hover:border-foreground",
                isFocused ? "flex border-foreground ring-1 ring-foreground" : "hidden @3xl:flex",
              )}
            >
              <header className="flex items-center gap-2">
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", style.className)}>{t(style.label)}</span>
                <Kbd className="text-muted-foreground">{i + 1}</Kbd>
                {option.chosen ? <span className="text-xs font-medium text-[#18794e]">{t("Picked ✓")}</span> : null}
                <span className="ml-auto font-mono text-xs text-muted-foreground">{t("{count} chars", { count: option.body.length })}</span>
              </header>
              <TelegramBubble channelName={channelName} className="flex-1">
                <TelegramRichText body={option.body} className="text-[13.5px]" />
              </TelegramBubble>
              <Button
                variant={isFocused ? "default" : "outline"}
                disabled={usePending || option.chosen}
                onClick={(e) => {
                  e.stopPropagation();
                  onUse(option);
                }}
              >
                {option.chosen ? t("In use") : t("Use {draft}", { draft: t(style.label) })}
                {isFocused && !option.chosen ? <Kbd>⏎</Kbd> : null}
              </Button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/** Honest progress: the draft call doesn't stream, so we show elapsed seconds, not fake steps. */
export function DraftSkeletons() {
  const t = useT();
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="@container flex flex-col gap-3" aria-live="polite">
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <AiMark className="size-5 motion-safe:animate-pulse" />
        {t("Writing 3 drafts from your notes, brand brain and recent posts")}
        <span className="font-mono tabular-nums">
          · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </span>
        {seconds >= 30 ? <span>· {t("Still writing, longer notes take more time.")}</span> : null}
      </p>
      <div className="grid gap-3 @3xl:grid-cols-3">
        {(["typical", "bold", "rare"] as const).map((label, i) => (
          <div key={label} className={cn("flex-col gap-3 rounded-2xl border bg-card p-3", i === 1 ? "flex" : "hidden @3xl:flex")}>
            <span className={cn("w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold", OPTION_STYLES[label].className)}>
              {t(OPTION_STYLES[label].label)}
            </span>
            <div className="flex flex-col gap-2 rounded-2xl bg-[#dce8f2] p-3">
              <Skeleton className="h-3 w-24 bg-white/80" />
              <Skeleton className="h-3 w-full bg-white/80" />
              <Skeleton className="h-3 w-11/12 bg-white/80" />
              <Skeleton className="h-3 w-4/5 bg-white/80" />
              <Skeleton className="h-3 w-2/3 bg-white/80" />
            </div>
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** After a pick, the drafts fold into one line that can open the comparison again. */
export function PickedStrip({
  picked,
  open,
  onToggle,
  actions,
}: {
  picked: Option | undefined;
  open: boolean;
  onToggle: () => void;
  actions?: React.ReactNode;
}) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card px-3 py-2 text-sm">
      <span className="text-muted-foreground">{picked ? t("Picked:") : t("Drafts:")}</span>
      {picked ? (
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", OPTION_STYLES[picked.label].className)}>
          {t(OPTION_STYLES[picked.label].label)}
        </span>
      ) : (
        <span>{t("none picked")}</span>
      )}
      <Button variant="ghost" size="sm" aria-expanded={open} onClick={onToggle}>
        {open ? t("Hide drafts") : t("Compare")}
        <ChevronDownIcon className={cn("transition-transform", open && "rotate-180")} />
      </Button>
      <span className="ml-auto flex items-center gap-2">{actions}</span>
    </div>
  );
}
