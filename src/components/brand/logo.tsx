import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-8 shrink-0", className)}>
      <rect width="64" height="64" rx="16" fill="#111111" />
      <path d="M15 15h34a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H29l-10 9v-9h-4a6 6 0 0 1-6-6V21a6 6 0 0 1 6-6Z" fill="#FFFFFF" />
      <path d="M32 19.5l2.9 7.1 7.1 2.9-7.1 2.9L32 39.5l-2.9-7.1-7.1-2.9 7.1-2.9Z" fill="#FF5A1F" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight", className)}>
      <LogoMark />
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
