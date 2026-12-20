"use client";

import { ChevronDownIcon } from "lucide-react";
import { useTransition } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { setUiLanguage } from "@/lib/i18n/actions";
import { LOCALE_LABELS, LOCALES, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/** Flags as SVG: emoji flags don't render on Windows (they show "GB" / "UZ"). */
export function Flag({ locale, className }: { locale: Locale; className?: string }) {
  const box = cn("inline-block shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10", className ?? "h-3.5 w-5");
  if (locale === "uz")
    return (
      <svg viewBox="0 0 20 14" aria-hidden="true" className={box}>
        <rect width="20" height="14" fill="#fff" />
        <rect width="20" height="4.4" fill="#1eb3e5" />
        <rect y="9.6" width="20" height="4.4" fill="#1eb53a" />
        <rect y="4.4" width="20" height="0.45" fill="#ce1126" />
        <rect y="9.15" width="20" height="0.45" fill="#ce1126" />
        <circle cx="3.4" cy="2.2" r="1.45" fill="#fff" />
        <circle cx="3.95" cy="2.2" r="1.25" fill="#1eb3e5" />
        {[6.3, 7.4, 8.5].map((x) => (
          <circle key={x} cx={x} cy={1.4} r="0.28" fill="#fff" />
        ))}
        {[6.3, 7.4, 8.5].map((x) => (
          <circle key={x} cx={x} cy={2.6} r="0.28" fill="#fff" />
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 60 42" aria-hidden="true" className={box}>
      <rect width="60" height="42" fill="#012169" />
      <path d="M0 0 60 42M60 0 0 42" stroke="#fff" strokeWidth="8" />
      <path d="M0 0 60 42M60 0 0 42" stroke="#C8102E" strokeWidth="3" />
      <path d="M30 0v42M0 21h60" stroke="#fff" strokeWidth="12" />
      <path d="M30 0v42M0 21h60" stroke="#C8102E" strokeWidth="7" />
    </svg>
  );
}

/**
 * Language switch: flag + "EN" / "UZ" + chevron; the menu lists flag, full name and code.
 * - mode "link" (landing, sign-in): full navigation to /uz or /en?next=…, so the proxy sets the cookie.
 * - mode "action" (inside the app): saves on the profile with setUiLanguage and re-renders.
 */
export function LanguageMenu({
  locale,
  mode,
  next,
  compact = false,
  className,
  align = "end",
  side = "bottom",
}: {
  locale: Locale;
  mode: "link" | "action";
  /** For mode "link": where to land after switching (default: the landing page in that language). */
  next?: string;
  /** Flag only (collapsed sidebar, tight headers). */
  compact?: boolean;
  className?: string;
  align?: "start" | "end";
  side?: "top" | "bottom";
}) {
  const [pending, startTransition] = useTransition();

  function choose(target: Locale) {
    if (target === locale) return;
    if (mode === "action") {
      startTransition(async () => {
        await setUiLanguage(target);
      });
      return;
    }
    const base = target === "uz" ? "/uz" : "/en";
    window.location.href = next ? `${base}?next=${encodeURIComponent(next)}` : base;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${LOCALE_LABELS[locale]}: ${locale === "uz" ? "tilni oʻzgartirish" : "change language"}`}
        disabled={pending}
        className={cn(
          "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-sm text-[#3a3935] transition hover:bg-foreground/[0.05] hover:text-foreground disabled:opacity-60 data-popup-open:bg-foreground/[0.06]",
          className,
        )}
      >
        <Flag locale={locale} />
        {compact ? null : <span className="text-xs font-semibold tracking-wide">{locale.toUpperCase()}</span>}
        {compact ? null : <ChevronDownIcon className="size-3.5 opacity-60" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-48">
        {LOCALES.map((l) => (
          <DropdownMenuItem
            key={l}
            lang={l}
            onClick={() => choose(l)}
            aria-current={l === locale ? "true" : undefined}
            className={cn("gap-2.5 py-2", l === locale && "bg-foreground/[0.05] font-medium")}
          >
            <Flag locale={l} />
            <span className="flex-1">{LOCALE_LABELS[l]}</span>
            <span className="text-xs font-medium text-muted-foreground">{l.toUpperCase()}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
