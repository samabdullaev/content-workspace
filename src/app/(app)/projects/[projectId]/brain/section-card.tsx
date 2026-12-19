"use client";

import { PencilIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Card chrome shared by every brain section: title, helper line, an always-visible Edit button.
export function CardFrame({
  title,
  description,
  editing,
  onEdit,
  editLabel = "Edit",
  flash,
  actions,
  children,
  onKeyDown,
}: {
  title: string;
  description?: string;
  editing: boolean;
  onEdit?: () => void;
  editLabel?: string;
  flash?: string | null;
  actions?: React.ReactNode;
  children: React.ReactNode;
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
}) {
  const t = useT();
  return (
    <section
      aria-label={title}
      onKeyDown={onKeyDown}
      className={cn("rounded-2xl border bg-card p-4 transition-shadow sm:p-5", editing && "ring-2 ring-foreground/10")}
    >
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {flash ? (
            <span role="status" className="mr-1 text-xs font-medium text-[#18794e]">
              {flash}
            </span>
          ) : null}
          {!editing ? actions : null}
          {!editing && onEdit ? (
            <Button type="button" variant="ghost" size="sm" onClick={onEdit} aria-label={`${t(editLabel)} ${title}`}>
              <PencilIcon />
              {t(editLabel)}
            </Button>
          ) : null}
        </div>
      </header>
      {children}
    </section>
  );
}

// Keyboard and leave-guard behaviour of a card in edit mode: ⌘/Ctrl+Enter saves, Esc cancels
// (or asks first when there are changes), and the browser warns before leaving with unsaved edits.
export function useCardEditor({ dirty, onSave, onCancel }: { dirty: boolean; onSave: () => void; onCancel: () => void }) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      onSave();
    } else if (event.key === "Escape") {
      // Let open popups (menus, selects) close themselves first.
      if (event.defaultPrevented) return;
      event.preventDefault();
      if (dirty && !confirming) setConfirming(true);
      else onCancel();
    }
  }

  return { onKeyDown, confirming, setConfirming };
}

export function EditorFooter({
  pending,
  error,
  confirming,
  onConfirmDiscard,
  onKeepEditing,
  onCancel,
  onSave,
}: {
  pending: boolean;
  error?: string | null;
  confirming: boolean;
  onConfirmDiscard: () => void;
  onKeepEditing: () => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const t = useT();
  return (
    <div className="mt-5 flex flex-col gap-3 border-t pt-4">
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {confirming ? (
        <div role="alert" className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-sm">{t("Discard your changes?")}</span>
          <Button type="button" variant="ghost" size="sm" onClick={onKeepEditing}>
            {t("Keep editing")}
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={onConfirmDiscard}>
            {t("Discard")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto hidden text-xs text-muted-foreground sm:inline">{t("⌘/Ctrl + Enter to save · Esc to cancel")}</span>
          <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
            {t("Cancel")}
          </Button>
          <Button type="button" onClick={onSave} disabled={pending}>
            {pending ? t("Saving…") : t("Save")}
          </Button>
        </div>
      )}
    </div>
  );
}

// An AI guess the founder hasn't confirmed yet (value stored with the "Suggested:" prefix).
export function GuessChip() {
  const t = useT();
  return (
    <span className="inline-flex items-center rounded-full border border-dashed border-[#ffb497] bg-[#fffbf8] px-2 py-px text-[11px] font-medium text-brand-ink">
      {t("Guess")}
    </span>
  );
}

// Briefly shows "Saved" after a save.
export function useFlash() {
  const [flash, setFlash] = useState<string | null>(null);
  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 2000);
    return () => window.clearTimeout(t);
  }, [flash]);
  return [flash, setFlash] as const;
}

export function ClampedText({ text, lines = 3 }: { text: string; lines?: 3 | 6 }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const long = text.length > (lines === 3 ? 220 : 420) || text.split("\n").length > lines;
  return (
    <div>
      <p
        className={cn(
          "text-sm leading-relaxed break-words whitespace-pre-line",
          long && !open && (lines === 3 ? "line-clamp-3" : "line-clamp-6"),
        )}
      >
        {text}
      </p>
      {long ? (
        <button type="button" onClick={() => setOpen(!open)} className="mt-1 text-xs font-medium text-muted-foreground hover:text-foreground">
          {open ? t("Show less") : t("Show more")}
        </button>
      ) : null}
    </div>
  );
}
