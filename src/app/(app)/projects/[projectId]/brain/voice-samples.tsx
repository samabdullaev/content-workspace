"use client";

import { MoreHorizontalIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { saveBrandFields } from "./actions";
import { CardFrame, ClampedText, EditorFooter, useCardEditor, useFlash } from "./section-card";

const MAX_SAMPLES = 12;
type EditRequest = { section: string; focus?: string | number } | null;

// The brand's own posts. Drafts copy their rhythm and words, so this card is always shown.
export function VoiceSamplesCard({
  projectId,
  samples,
  editing,
  onEdit,
  onClose,
  onDirtyChange,
}: {
  projectId: string;
  samples: string[];
  editing: EditRequest;
  onEdit: (focus?: number) => void;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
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
      toast("Sample removed", {
        action: {
          label: "Undo",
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
          if (saved) setFlash("Saved");
          onClose();
        }}
        onDirtyChange={onDirtyChange}
      />
    );
  }

  const canAdd = samples.length < MAX_SAMPLES;
  return (
    <CardFrame
      title="Voice samples"
      description="Real posts by this brand. Drafts copy their rhythm and words, not their facts."
      editing={false}
      onEdit={samples.length > 0 ? () => onEdit(0) : undefined}
      flash={flash}
      actions={
        canAdd ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onEdit(samples.length)}>
            <PlusIcon />
            Add sample
          </Button>
        ) : null
      }
    >
      {samples.length === 0 ? (
        <div className="rounded-xl border border-dashed px-4 py-6 text-center">
          <p className="text-sm text-muted-foreground">No samples yet. Drafts copy rhythm and words from 3–8 real posts.</p>
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => onEdit(0)}>
            <PlusIcon />
            Paste a post
          </Button>
        </div>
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
                    <Button type="button" variant="ghost" size="icon-sm" className="-mt-1 -mr-1 text-muted-foreground" aria-label={`Sample ${i + 1} actions`} />
                  }
                >
                  <MoreHorizontalIcon />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem onClick={() => onEdit(i)}>Edit</DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={() => remove(i)}>
                    <Trash2Icon />
                    Remove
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
      title="Voice samples"
      description="Paste whole posts, exactly as published. Empty boxes are ignored."
      editing
      onKeyDown={editor.onKeyDown}
    >
      <ol className="flex flex-col gap-3">
        {draft.map((sample, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-2 w-5 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
            <Textarea
              aria-label={`Sample ${i + 1}`}
              autoFocus={i === focus}
              value={sample}
              maxLength={4000}
              onChange={(e) => setDraft(draft.map((s, j) => (j === i ? e.target.value : s)))}
              placeholder="Paste a post you're proud of."
              className="max-h-80 min-h-24"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="mt-1 text-muted-foreground"
              aria-label={`Remove sample ${i + 1}`}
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
          Add another sample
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
