import { EyeIcon } from "lucide-react";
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

/** A Telegram channel post: wallpaper, white bubble, channel name in Telegram blue, views and time. */
export function TelegramBubble({
  channelName,
  time,
  className,
  children,
}: {
  channelName: string;
  time?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-2xl bg-[#dce8f2] bg-[radial-gradient(#c9dbe9_1px,transparent_1px)] [background-size:14px_14px] p-3", className)}>
      <div className="rounded-2xl rounded-bl-md bg-white px-3.5 pt-2.5 pb-1.5 shadow-[0_1px_1px_rgba(0,0,0,0.08)]">
        <div className="text-[13px] font-semibold text-[#2481cc]">{channelName}</div>
        <div className="mt-1">{children}</div>
        <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-[#8c9aa8]">
          <EyeIcon className="size-3" aria-hidden="true" />
          <span aria-label="Views">—</span>
          <span className="ml-1">{time ?? "10:00"}</span>
        </div>
      </div>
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
