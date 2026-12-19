"use client";

import { CheckIcon, PlusIcon, StarIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { PlatformMark } from "@/components/app/platform-mark";
import { Button } from "@/components/ui/button";
import type { ComposerChannel } from "@/app/(app)/projects/[projectId]/new-post-actions";
import type { Signature } from "@/lib/signatures";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";

/** Channel multi-select as chips. The first picked channel holds the original; the others get versions. */
export function ChannelChips({
  channels,
  selected,
  onToggle,
  projectId,
  disabled,
}: {
  channels: ComposerChannel[];
  selected: string[];
  onToggle: (id: string) => void;
  projectId: string;
  disabled?: boolean;
}) {
  const t = useT();
  if (channels.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        {t("No channels yet.")}{" "}
        <Link href={`/projects/${projectId}/channels`} className="font-medium text-foreground underline-offset-4 hover:underline">
          {t("Add a channel")}
        </Link>{" "}
        {t("to preview and publish. You can still save the post.")}
      </p>
    );
  }
  return (
    <div role="group" aria-label={t("Channels")} className="flex flex-wrap gap-1.5">
      {channels.map((c) => {
        const on = selected.includes(c.id);
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onToggle(c.id)}
            className={cn(
              "inline-flex h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60",
              on ? "border-foreground bg-foreground/[0.06] text-foreground" : "bg-card text-foreground hover:bg-foreground/[0.04]",
            )}
          >
            <PlatformMark platform={c.platform} channelName={c.name} size={16} />
            <span className="truncate">{c.name}</span>
            {on ? <CheckIcon aria-hidden="true" className="size-3.5" /> : <PlusIcon aria-hidden="true" className="size-3.5 text-muted-foreground" />}
          </button>
        );
      })}
    </div>
  );
}

export type SignatureNote = { signature: Signature; on: boolean; keys: string[]; where: string };

/**
 * Starred signatures for the text being edited: shown word for word under the field, removable, and
 * addable back. They're appended on save (and shown in the preview), never typed into the field.
 */
export function SignatureNotes({ notes, onToggle, projectId }: { notes: SignatureNote[]; onToggle: (keys: string[], on: boolean) => void; projectId: string }) {
  const t = useT();
  if (notes.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1.5" aria-label={t("Signatures")}>
      {notes.map(({ signature, on, keys, where }) => (
        <li key={`${signature.id}-${keys.join()}`} className={cn("rounded-xl border border-dashed px-3 py-2", on ? "bg-muted/40" : "bg-transparent")}>
          <div className="flex items-center gap-2 text-xs">
            <StarIcon aria-hidden="true" className={cn("size-3.5 shrink-0", on ? "fill-current text-[#d98a00]" : "text-muted-foreground")} />
            <span className="min-w-0 flex-1">
              <span className="font-medium">{on ? t("Signature added") : t("Signature removed")}</span>
              <span className="text-muted-foreground">
                {" "}
                · “{signature.name}” · {where} ·{" "}
                <Link href={`/projects/${projectId}/library`} className="underline-offset-4 hover:underline">
                  {t("Library")}
                </Link>
              </span>
            </span>
            <Button type="button" variant="ghost" size="xs" onClick={() => onToggle(keys, !on)} aria-label={on ? t("Remove signature {name}", { name: signature.name }) : t("Add signature {name} back", { name: signature.name })}>
              {on ? (
                <>
                  <XIcon /> {t("Remove")}
                </>
              ) : (
                <>
                  <PlusIcon /> {t("Add back")}
                </>
              )}
            </Button>
          </div>
          {on ? <p className="mt-1 text-[13px] leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">{signature.text_value}</p> : null}
        </li>
      ))}
    </ul>
  );
}
