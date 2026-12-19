"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { PlatformMark } from "@/components/app/platform-mark";
import { SelectField } from "@/components/app/controls/select-field";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { saveAsset } from "./actions";
import { KIND_COPY, NAME_MAX, SNIPPET_NAME_SUGGESTIONS, TEXT_MAX, type Asset, type LibraryChannel, type TextAssetKind } from "./fields";

const ALL_CHANNELS = "all";

export type DialogTarget = { kind: TextAssetKind; asset: Asset | null };

// One dialog for add and edit. Mounted with a key per target so its fields start fresh.
export function AssetDialog({
  projectId,
  target,
  channels,
  onClose,
}: {
  projectId: string;
  target: DialogTarget;
  channels: LibraryChannel[];
  onClose: () => void;
}) {
  const t = useT();
  const { kind, asset } = target;
  const copy = KIND_COPY[kind];
  const [name, setName] = useState(asset?.name ?? "");
  const [text, setText] = useState(asset?.text_value ?? "");
  const [channel, setChannel] = useState(asset?.channel_id ?? ALL_CHANNELS);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await saveAsset(projectId, asset?.id ?? null, {
        kind,
        name,
        text,
        channelId: kind === "snippet" && channel !== ALL_CHANNELS ? channel : null,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      toast.success(asset ? t("Saved.") : t(copy.added));
      onClose();
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{asset ? t(copy.editTitle) : t(copy.addTitle)}</DialogTitle>
            <DialogDescription>{t(copy.empty)}</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2">
            <Label htmlFor="asset-name">{t(copy.nameLabel)}</Label>
            <Input
              id="asset-name"
              autoFocus
              value={name}
              maxLength={NAME_MAX}
              onChange={(e) => setName(e.target.value)}
              placeholder={t(copy.namePlaceholder)}
              className="h-10"
            />
            {kind === "snippet" ? <NameSuggestions current={name} onPick={setName} /> : null}
          </div>

          {kind === "snippet" ? <ChannelField channels={channels} value={channel} onChange={setChannel} /> : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="asset-text">{t(copy.textLabel)}</Label>
            <Textarea
              id="asset-text"
              value={text}
              maxLength={TEXT_MAX}
              onChange={(e) => setText(e.target.value)}
              placeholder={t(copy.textPlaceholder)}
              className={cn("font-sans", kind === "glossary" ? "min-h-16" : "min-h-36")}
            />
            {kind === "reference_post" ? (
              <p className="text-xs text-muted-foreground">{t("Style reference only. The AI never copies its sentences or facts.")}</p>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={pending || name.trim().length === 0}>
              {pending ? t("Saving…") : asset ? t("Save") : t("Add")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Suggested names are filled in the UI language (the name is free text).
function NameSuggestions({ current, onPick }: { current: string; onPick: (name: string) => void }) {
  const t = useT();
  return (
    <div className="flex flex-wrap gap-1.5">
      {SNIPPET_NAME_SUGGESTIONS.map((key) => {
        const s = t(key);
        return (
          <button
            key={key}
            type="button"
            onClick={() => onPick(s)}
            aria-pressed={current === s}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs transition-colors hover:bg-muted",
              current === s && "border-foreground/40 bg-muted font-medium",
            )}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}

function ChannelField({ channels, value, onChange }: { channels: LibraryChannel[]; value: string; onChange: (v: string) => void }) {
  const t = useT();
  const current = channels.find((c) => c.id === value);
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="asset-channel">{t("Channel")}</Label>
      <div className="flex items-center gap-2">
        <PlatformMark platform={current?.platform} channelName={current?.name} size={18} className={current ? undefined : "hidden"} />
        <SelectField
          id="asset-channel"
          aria-label={t("Channel")}
          value={value}
          onValueChange={(v) => onChange(v || ALL_CHANNELS)}
          options={[
            { value: ALL_CHANNELS, label: t("All channels (brand-wide)") },
            ...channels.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
      </div>
      <p className="text-xs text-muted-foreground">{t("Pick a channel when this snippet belongs to one channel only, like a Telegram footer.")}</p>
    </div>
  );
}
