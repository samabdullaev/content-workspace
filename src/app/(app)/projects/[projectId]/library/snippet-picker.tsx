"use client";

import { ChevronDownIcon, TextQuoteIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { listSnippets, type PickerSnippet } from "./actions";

/**
 * Lets the editor insert a Library snippet verbatim. Shows brand-wide snippets plus those
 * for `channelId` (pass null for a post with no channel yet). Loads fresh each time it opens.
 */
export function SnippetPicker({
  projectId,
  channelId,
  onInsert,
  disabled,
}: {
  projectId: string;
  channelId: string | null;
  onInsert: (text: string) => void;
  disabled?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [snippets, setSnippets] = useState<PickerSnippet[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startTransition] = useTransition();

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    setError(null);
    startTransition(async () => {
      const res = await listSnippets(projectId, channelId);
      if (res.error) setError(res.error);
      else setSnippets(res.snippets ?? []);
    });
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger render={<Button type="button" variant="outline" size="sm" disabled={disabled} />}>
        <TextQuoteIcon />
        {t("Snippet")}
        <ChevronDownIcon />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)] gap-2 p-2">
        <p className="px-2 pt-1 text-xs font-medium text-muted-foreground">{t("Insert a snippet, word for word")}</p>
        <SnippetList
          snippets={snippets}
          loading={loading}
          error={error}
          onPick={(text) => {
            onInsert(text);
            setOpen(false);
          }}
        />
        <Button
          variant="ghost"
          size="sm"
          className="justify-start text-muted-foreground"
          nativeButton={false}
          render={<Link href={`/projects/${projectId}/library`} />}
        >
          {t("Manage snippets in the Library")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function SnippetList({
  snippets,
  loading,
  error,
  onPick,
}: {
  snippets: PickerSnippet[] | null;
  loading: boolean;
  error: string | null;
  onPick: (text: string) => void;
}) {
  const t = useT();
  if (error) {
    return (
      <p role="alert" className="px-2 py-3 text-sm text-destructive">
        {error}
      </p>
    );
  }
  if (!snippets) return <p className="px-2 py-3 text-sm text-muted-foreground">{t("Loading…")}</p>;
  if (snippets.length === 0) {
    return <p className="px-2 py-3 text-sm text-muted-foreground">{t("No snippets for this channel yet. Add headers and footers in the Library.")}</p>;
  }
  return (
    <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto overscroll-contain" aria-busy={loading}>
      {snippets.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => onPick(s.text_value)}
            className="flex w-full flex-col gap-0.5 rounded-lg px-2 py-2 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <span className="min-w-0 flex-1 truncate">{s.name}</span>
              <span className="shrink-0 text-xs font-normal text-muted-foreground">{s.channel_id ? t("This channel") : t("All channels")}</span>
            </span>
            <span className="line-clamp-2 text-xs break-words whitespace-pre-wrap text-muted-foreground">{s.text_value}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
