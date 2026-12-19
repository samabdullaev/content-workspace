"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { PlatformMark } from "@/components/app/platform-mark";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { PLATFORMS, STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { adaptItem } from "./actions";
import type { BrandChannel, Versions } from "./editor-utils";

const LANGUAGE_CHIPS: Record<BrandChannel["language"], string> = { en: "EN", uz: "UZ", uz_cyrl: "ЎЗ", ru: "RU" };

function itemHref(projectId: string, id: string) {
  return `/projects/${projectId}/items/${id}`;
}

/** "Version of: <original>" plus one chip per version: Original · Telegram · LinkedIn · YouTube. */
export function VersionsStrip({
  projectId,
  currentId,
  versions,
  brandChannels,
}: {
  projectId: string;
  currentId: string;
  versions: Versions;
  brandChannels: BrandChannel[];
}) {
  const t = useT();
  if (!versions.parent && versions.children.length === 0) return null;
  const byId = new Map(brandChannels.map((c) => [c.id, c]));
  const all = [{ ...versions.original, original: true }, ...versions.children.map((c) => ({ ...c, original: false }))];

  return (
    <div className="flex flex-col gap-1.5">
      {versions.parent ? (
        <p className="text-sm text-muted-foreground">
          {t("Version of:")}{" "}
          <Link href={itemHref(projectId, versions.parent.id)} className="font-medium text-foreground underline underline-offset-2 hover:text-foreground/80">
            {versions.parent.title}
          </Link>
        </p>
      ) : null}
      <nav aria-label={t("Channel versions")} className="flex flex-wrap items-center gap-1.5">
        {all.map((v) => {
          const channel = v.channel_id ? byId.get(v.channel_id) : undefined;
          const current = v.id === currentId;
          const status = STATUS_STYLES[v.status];
          const name = channel ? channel.name : t("No channel");
          return (
            <Link
              key={v.id}
              href={itemHref(projectId, v.id)}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs",
                current ? "border-foreground bg-foreground text-background" : "bg-card hover:border-foreground/40 hover:bg-muted/60",
              )}
            >
              <PlatformMark platform={channel?.platform} channelName={channel?.name} size={14} />
              <span className="truncate">{v.original ? `${t("Original")} · ${name}` : name}</span>
              <span aria-label={t(status.label)} title={t(status.label)} className={current ? "opacity-80" : "text-muted-foreground"}>
                {status.symbol}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** Pick other channels of this brand; one AI call writes a version for each. */
export function AdaptPanel({
  projectId,
  itemId,
  brandChannels,
  versions,
  beforeRun,
}: {
  projectId: string;
  itemId: string;
  brandChannels: BrandChannel[];
  versions: Versions;
  /** Saves pending edits first, so the versions are written from the text on screen. */
  beforeRun: () => Promise<boolean>;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const taken = new Set(versions.children.map((c) => c.channel_id));
  const others = brandChannels.filter((c) => c.id !== versions.original.channel_id);
  const available = others.filter((c) => !taken.has(c.id));

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function run() {
    setPending(true);
    setError(undefined);
    try {
      if (!(await beforeRun())) {
        setError(t("Your text isn't saved yet. Press Retry next to the save status, then adapt."));
        return;
      }
      const result = await adaptItem(projectId, itemId, selected);
      if (result.error) {
        setError(result.error);
        return;
      }
      const n = result.created ?? 0;
      toast.success(t(n === 1 ? "{count} version written. Open it above to edit." : "{count} versions written. Open each one above to edit.", { count: n }));
      setSelected([]);
      setOpen(false);
    } catch (err) {
      console.error("adapt failed:", err);
      setError(t("Something went wrong. Try again."));
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <Button variant="outline" className="w-fit" onClick={() => setOpen(true)}>
        <AiMark className="size-4" />
        {t("Adapt for other channels")}
      </Button>
    );
  }

  return (
    <section aria-label={t("Adapt for other channels")} className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{t("Adapt for other channels")}</h3>
          <p className="text-xs text-muted-foreground">
            {t("Writes a version per channel in its language, following its platform limits and “How to write here”.")}
          </p>
        </div>
        <Button size="xs" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
          {t("Close")}
        </Button>
      </div>

      {others.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("This brand has no other channels yet.")}{" "}
          <Link href={`/projects/${projectId}/channels`} className="font-medium text-foreground underline underline-offset-2">
            {t("Add LinkedIn or YouTube")}
          </Link>
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Channels")}>
          {others.map((c) => {
            const done = taken.has(c.id);
            const on = selected.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                disabled={done || pending}
                onClick={() => toggle(c.id)}
                className={cn(
                  "flex max-w-full cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm disabled:cursor-default",
                  on ? "border-foreground bg-foreground/5 ring-1 ring-foreground" : "bg-card hover:border-foreground/40 hover:bg-muted/60",
                  done && "border-dashed bg-transparent text-muted-foreground hover:bg-transparent",
                )}
              >
                <PlatformMark platform={c.platform} channelName={c.name} size={18} />
                <span className="min-w-0 truncate">{c.name}</span>
                <span className="rounded border px-1 font-mono text-[10px] text-muted-foreground">{LANGUAGE_CHIPS[c.language]}</span>
                {done ? <span className="text-xs">{t("✓ has a version")}</span> : on ? <span aria-hidden="true">✓</span> : null}
              </button>
            );
          })}
        </div>
      )}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {available.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={selected.length === 0 || pending} onClick={() => void run()}>
            {pending
              ? t(selected.length === 1 ? "Writing {count} version…" : "Writing {count} versions…", { count: selected.length })
              : selected.length
                ? t(selected.length === 1 ? "Write {count} version" : "Write {count} versions", { count: selected.length })
                : t("Pick channels")}
          </Button>
          <span className="text-xs text-muted-foreground">
            {t("One request for all of them.")}
            {selected.some((id) => others.find((c) => c.id === id)?.platform === "youtube")
              ? ` ${t("{platform} also gets a title, tags and a thumbnail brief.", { platform: PLATFORMS.youtube.label })}`
              : ""}
          </span>
        </div>
      ) : others.length > 0 ? (
        <p className="text-xs text-muted-foreground">{t("Every channel already has a version.")}</p>
      ) : null}
    </section>
  );
}
