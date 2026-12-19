import { BellOffIcon, ExternalLinkIcon, EyeIcon, PinIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function CharRing({ used, max }: { used: number; max: number }) {
  const ratio = Math.min(used / max, 1);
  const r = 8;
  const c = 2 * Math.PI * r;
  const color = used > max ? "#c2362b" : ratio >= 0.8 ? "#d98a00" : "#a3a09a";
  return (
    <span className={cn("flex items-center gap-1.5 font-mono text-xs", used > max ? "text-destructive" : "text-muted-foreground")}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r={r} fill="none" stroke="#e7e5e0" strokeWidth="2.5" />
        <circle
          cx="10"
          cy="10"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          transform="rotate(-90 10 10)"
          className="transition-[stroke-dashoffset] duration-200"
        />
      </svg>
      <span>
        {max - used}
        <span className="sr-only"> characters left of {max}</span>
      </span>
    </span>
  );
}

/**
 * A Telegram channel post: wallpaper, white bubble, channel name in Telegram blue, views and time.
 * URL buttons sit under the bubble like Telegram's inline keyboard; pin and silent show as small marks.
 */
export function TelegramBubble({
  channelName,
  time,
  className,
  buttons,
  pinned,
  silent,
  children,
}: {
  channelName: string;
  time?: string;
  className?: string;
  buttons?: { text: string; url: string }[];
  pinned?: boolean;
  silent?: boolean;
  children: React.ReactNode;
}) {
  const shownButtons = (buttons ?? []).filter((b) => b.text.trim());
  return (
    <div className={cn("rounded-2xl bg-[#dce8f2] bg-[radial-gradient(#c9dbe9_1px,transparent_1px)] [background-size:14px_14px] p-3", className)}>
      <div className="rounded-2xl rounded-bl-md bg-white px-3.5 pt-2.5 pb-1.5 shadow-[0_1px_1px_rgba(0,0,0,0.08)]">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#2481cc]">
          {channelName}
          {pinned ? (
            <span className="ml-auto flex items-center gap-1 text-[11px] font-normal text-[#8c9aa8]">
              <PinIcon className="size-3" aria-hidden="true" /> Pinned
            </span>
          ) : null}
        </div>
        <div className="mt-1">{children}</div>
        <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-[#8c9aa8]">
          {silent ? <BellOffIcon className="mr-1 size-3" aria-label="Sent silently" /> : null}
          <EyeIcon className="size-3" aria-hidden="true" />
          <span aria-label="Views">—</span>
          <span className="ml-1">{time ?? "10:00"}</span>
        </div>
      </div>
      {shownButtons.length ? (
        <div className="mt-1 flex flex-col gap-1">
          {shownButtons.map((button, i) => (
            <span
              key={i}
              title={button.url}
              className="relative flex h-9 items-center justify-center rounded-xl bg-[#5b7a95]/45 px-6 text-[13.5px] font-medium text-white"
            >
              <span className="truncate">{button.text}</span>
              <ExternalLinkIcon className="absolute top-1.5 right-1.5 size-2.5 opacity-80" aria-hidden="true" />
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "hidden h-5 min-w-5 items-center justify-center rounded border border-current/20 px-1 font-mono text-[10px] leading-none opacity-70 lg:inline-flex",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
