"use client";

import { MoreHorizontalIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getHistoryRun, importChannelHistory } from "../start/history-actions";
import { saveBrandFields } from "./actions";
import { CardFrame, ClampedText, EditorFooter, useCardEditor, useFlash } from "./section-card";

const MAX_SAMPLES = 12;
type EditRequest = { section: string; focus?: string | number } | null;

// The brand's own posts. Drafts copy their rhythm and words, so this card is always shown.
export function VoiceSamplesCard({
  projectId,
  readableChannel,
  samples,
  editing,
  onEdit,
  onClose,
  onDirtyChange,
}: {
  projectId: string;
  readableChannel: { id: string; handle: string } | null;
  samples: string[];
  editing: EditRequest;
  onEdit: (focus?: number) => void;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const t = useT();
  const [flash, setFlash] = useFlash();
  const [, startTransition] = useTransition();

  function remove(index: number) {
    const next = samples.filter((_, i) => i !== index);
    startTransition(async () => {
      const res = await saveBrandFields(projectId, { voice_samples: next });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast(t("Sample removed"), {
        action: {
          label: t("Undo"),
          onClick: () => {
            startTransition(async () => {
              const undo = await saveBrandFields(projectId, { voice_samples: samples });
              if (undo.error) toast.error(undo.error);
            });
          },
        },
      });
    });
  }

  if (editing) {
    const adding = editing.focus === samples.length;
    return (
      <SamplesEditor
        projectId={projectId}
        initial={adding ? [...samples, ""] : samples.length === 0 ? [""] : samples}
        saved={samples}
        focus={typeof editing.focus === "number" ? editing.focus : 0}
        onDone={(saved) => {
          if (saved) setFlash(t("Saved"));
          onClose();
        }}
        onDirtyChange={onDirtyChange}
      />
    );
  }

  const canAdd = samples.length < MAX_SAMPLES;
  return (
    <CardFrame
      title={t("Voice samples")}
      description={t("Real posts by this brand. Drafts copy their rhythm and words, not their facts.")}
      editing={false}
      onEdit={samples.length > 0 ? () => onEdit(0) : undefined}
      flash={flash}
      actions={
        canAdd ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onEdit(samples.length)}>
            <PlusIcon />
            {t("Add sample")}
          </Button>
        ) : null
      }
    >
      {samples.length === 0 ? (
        <SamplesEmpty projectId={projectId} channel={readableChannel} onPaste={() => onEdit(0)} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {samples.map((sample, i) => (
            <li key={i} className="flex min-w-0 gap-1 rounded-xl bg-background p-3">
              <div className="min-w-0 flex-1">
                <ClampedText text={sample} lines={6} />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button type="button" variant="ghost" size="icon-sm" className="-mt-1 -mr-1 text-muted-foreground" aria-label={t("Sample {number} actions", { number: i + 1 })} />
                  }
                >
                  <MoreHorizontalIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem onClick={() => onEdit(i)}>{t("Edit")}</DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={() => remove(i)}>
                    <Trash2Icon />
                    {t("Remove")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}
    </CardFrame>
  );
}

function SamplesEditor({
  projectId,
  initial,
  saved,
  focus,
  onDone,
  onDirtyChange,
}: {
  projectId: string;
  initial: string[];
  saved: string[];
  focus: number;
  onDone: (saved: boolean) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const t = useT();
  const [draft, setDraftState] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const cleaned = draft.map((s) => s.trim()).filter(Boolean);
  const dirty = JSON.stringify(cleaned) !== JSON.stringify(saved);

  function setDraft(next: string[]) {
    setDraftState(next);
    onDirtyChange(JSON.stringify(next.map((s) => s.trim()).filter(Boolean)) !== JSON.stringify(saved));
  }

  function save() {
    if (!dirty) return onDone(false);
    setError(null);
    startTransition(async () => {
      const res = await saveBrandFields(projectId, { voice_samples: cleaned });
      if (res.error) setError(res.error);
      else onDone(true);
    });
  }

  const editor = useCardEditor({ dirty, onSave: save, onCancel: () => onDone(false) });

  return (
    <CardFrame
      title={t("Voice samples")}
      description={t("Paste whole posts, exactly as published. Empty boxes are ignored.")}
      editing
      onKeyDown={editor.onKeyDown}
    >
      <ol className="flex flex-col gap-3">
        {draft.map((sample, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-2 w-5 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
            <Textarea
              aria-label={t("Sample {number}", { number: i + 1 })}
              autoFocus={i === focus}
              value={sample}
              maxLength={4000}
              onChange={(e) => setDraft(draft.map((s, j) => (j === i ? e.target.value : s)))}
              placeholder={t("Paste a post you're proud of.")}
              className="max-h-80 min-h-24"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="mt-1 text-muted-foreground"
              aria-label={t("Remove sample {number}", { number: i + 1 })}
              onClick={() => setDraft(draft.filter((_, j) => j !== i))}
            >
              <Trash2Icon />
            </Button>
          </li>
        ))}
      </ol>
      {draft.length < MAX_SAMPLES ? (
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setDraft([...draft, ""])}>
          <PlusIcon />
          {t("Add another sample")}
        </Button>
      ) : null}
      <EditorFooter
        pending={pending}
        error={error}
        confirming={editor.confirming}
        onConfirmDiscard={() => onDone(false)}
        onKeepEditing={() => editor.setConfirming(false)}
        onCancel={() => (dirty ? editor.setConfirming(true) : onDone(false))}
        onSave={save}
      />
    </CardFrame>
  );
}

/**
 * No samples yet: read them from the brand's public channel (the same history import as Channels → Import history,
 * whose learning step picks the posts that best show the voice). Pasting stays as the fallback.
 */
function SamplesEmpty({ projectId, channel, onPaste }: { projectId: string; channel: { id: string; handle: string } | null; onPaste: () => void }) {
  const t = useT();
  const router = useRouter();
  const [reading, setReading] = useState(false);
  const [pending, startTransition] = useTransition();
  const label = channel ? (channel.handle.startsWith("@") || channel.handle.includes("/") ? channel.handle : `@${channel.handle}`) : "";

  function read() {
    if (!channel) return;
    startTransition(async () => {
      const res = await importChannelHistory(projectId, channel.id);
      if (res.error || !res.run) {
        toast.error(res.error ?? t("Couldn't start reading the channel."));
        return;
      }
      setReading(true);
      const runId = res.run.id;
      // The import runs in the background (about a minute); check on it until it finishes, then show the samples.
      for (let i = 0; i < 45; i++) {
        await new Promise((r) => setTimeout(r, 4000));
        const poll = await getHistoryRun(projectId, runId);
        const status = poll.run?.status;
        if (status === "done" || status === "failed" || poll.error) {
          setReading(false);
          if (status === "done") toast.success(t("Read {channel}. Voice samples are below.", { channel: label }));
          else toast.error(poll.run?.message ?? poll.error ?? t("Couldn't read the channel."));
          router.refresh();
          return;
        }
      }
      setReading(false);
      toast(t("Still reading {channel}. Samples will appear here when it's done.", { channel: label }));
    });
  }

  return (
    <div className="rounded-xl border border-dashed px-4 py-6 text-center">
      {channel ? (
        <>
          <p className="text-sm text-muted-foreground">
            {reading
              ? t("Reading your last posts on {channel}… about a minute.", { channel: label })
              : t("Postbrain can read your last posts on {channel} and keep the ones that sound most like you.", { channel: label })}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button type="button" size="sm" onClick={read} disabled={pending || reading}>
              <AiMark className="size-4" />
              {reading ? t("Reading…") : t("Read {channel}", { channel: label })}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onPaste} disabled={reading}>
              {t("Paste a post instead")}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {t("Add your public Telegram channel and Postbrain reads your posts for you. Drafts copy their rhythm and words, not their facts.")}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button size="sm" nativeButton={false} render={<Link href={`/projects/${projectId}/channels`} />}>
              {t("Add your channel")}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onPaste}>
              <PlusIcon />
              {t("Paste a post")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
