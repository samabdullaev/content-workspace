import { cn } from "@/lib/utils";

// Brand tile with the brand's initial. One shared gradient until projects.color exists in the schema
// (deriving a colour from the name would be fake data).
const TILE_SIZES = {
  xs: "size-4 rounded-[5px] text-[9px]",
  sm: "size-6 rounded-md text-xs",
  md: "size-9 rounded-[10px] text-sm",
} as const;

export function BrandTile({ name, size = "md", className }: { name: string; size?: keyof typeof TILE_SIZES; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-linear-to-br from-[#ffb547] to-brand font-heading leading-none font-bold text-white",
        TILE_SIZES[size],
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase() || "B"}
    </span>
  );
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border bg-panel px-1 font-sans text-[11px] leading-none font-medium text-muted-foreground",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
