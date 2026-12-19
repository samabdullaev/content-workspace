"use client";

import { useT } from "@/components/i18n/i18n-provider";
import { PLATFORMS } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

type Platform = Database["public"]["Enums"]["platform"];

// Simple brand glyphs (Lucide has no brand icons). White mark on the platform colour.
function Glyph({ platform }: { platform: Platform }) {
  switch (platform) {
    case "telegram":
      return <path d="M5 11.6 17.4 6.8c.6-.2 1.1.1.9.9l-2.1 9.9c-.2.7-.6.9-1.2.6l-3.2-2.4-1.5 1.5c-.2.2-.3.3-.7.3l.2-3.3 6-5.4c.3-.2-.1-.4-.4-.2l-7.4 4.7-3.2-1c-.7-.2-.7-.7.2-1Z" fill="#fff" />;
    case "linkedin":
      return (
        <g fill="#fff">
          <rect x="6.2" y="9.6" width="2.6" height="8" rx=".3" />
          <circle cx="7.5" cy="7" r="1.5" />
          <path d="M10.8 9.6h2.5v1.1c.4-.7 1.3-1.3 2.6-1.3 2.2 0 2.8 1.4 2.8 3.3v4.9h-2.6v-4.4c0-1-.3-1.6-1.2-1.6s-1.5.7-1.5 1.7v4.3h-2.6Z" />
        </g>
      );
    case "youtube":
      return <path d="M10 8.5v7l6-3.5Z" fill="#fff" />;
    case "instagram":
      return (
        <g fill="none" stroke="#fff" strokeWidth="1.6">
          <rect x="6.5" y="6.5" width="11" height="11" rx="3.2" />
          <circle cx="12" cy="12" r="2.6" />
          <circle cx="15.3" cy="8.7" r=".5" fill="#fff" stroke="none" />
        </g>
      );
    case "x":
      return <path d="M7 7h2.6l2.7 3.7L15.4 7h1.4l-3.9 4.6L17.2 17h-2.6l-2.9-4-3.4 4H6.9l4.2-5Z" fill="#fff" />;
  }
}

/** Platform icon: shape and label say the platform, not colour alone. Null platform = no channel yet. */
export function PlatformMark({
  platform,
  channelName,
  size = 14,
  className,
}: {
  platform: Platform | null | undefined;
  channelName?: string | null;
  size?: number;
  className?: string;
}) {
  const t = useT();
  if (!platform) {
    return (
      <span
        role="img"
        aria-label={t("No channel: can't publish yet")}
        title={t("No channel: can't publish yet")}
        className={cn("inline-block shrink-0 rounded-full border border-dashed border-muted-foreground/60", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  const label = channelName ? `${PLATFORMS[platform].label} · ${channelName}` : PLATFORMS[platform].label;
  return (
    <svg role="img" aria-label={label} viewBox="0 0 24 24" width={size} height={size} className={cn("shrink-0", className)}>
      <rect width="24" height="24" rx={platform === "instagram" ? 7 : 12} fill={PLATFORMS[platform].color} />
      <Glyph platform={platform} />
    </svg>
  );
}
