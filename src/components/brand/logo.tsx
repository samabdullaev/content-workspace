import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-heading text-lg font-bold", className)}>
      <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-lg bg-foreground">
        <span className="size-2.5 rounded-full bg-brand" />
      </span>
      Postbrain
    </span>
  );
}

export function AiMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#ff8a3d] to-[#ff3d6e]",
        className,
      )}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round">
        <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2Z" />
      </svg>
    </span>
  );
}

export function TelegramMark({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex size-7 items-center justify-center rounded-full bg-[#2aabee]", className)}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round">
        <path d="m22 3-20 8 7 2 2 7 4-5 5 4Z" />
      </svg>
    </span>
  );
}
