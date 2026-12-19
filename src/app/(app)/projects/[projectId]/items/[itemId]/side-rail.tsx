"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { findSlots, locateAiPhrases, type Slot } from "@/lib/ai/style";
import { LANGUAGE_LABELS, PLATFORMS } from "@/lib/constants";
import { checkPlatform, type CheckRow, type Platform } from "@/lib/platform-specs";
import { cn } from "@/lib/utils";
import { updateItem } from "./actions";
import { formatBrandDateTime, type Channel, type EditorItem } from "./editor-utils";

type Field = "body" | "title";

function Chip({ slot, tone, onClick }: { slot: Slot; tone: "warn" | "ai"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-md border px-1.5 py-0.5 font-mono text-xs hover:border-foreground",
        tone === "warn" ? "border-[#ffd3bf] bg-[#fff4ee] text-[#b23d0c]" : "border-[#e2d9fd] bg-[#f6f3ff] text-[#5b3fc4]",
      )}
    >
      {slot.text}
    </button>
  );
}

const ROW_TONE = {
  ok: { className: "text-[#18794e]", mark: "✓" },
  warn: { className: "text-[#b23d0c]", mark: "!" },
  info: { className: "text-[#1f57b8]", mark: "i" },
} as const;

function Row({
  label,
  ok,
  status,
  value,
  hint,
  children,
}: {
  label: string;
  ok?: boolean;
  status?: CheckRow["status"];
  value?: string;
  hint?: string;
  children?: React.ReactNode;
}) {
  const tone = ROW_TONE[status ?? (ok ? "ok" : "warn")];
  return (
    <li className="flex flex-col gap-1.5 py-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">{label}</span>
        <span className={cn("text-right font-medium", tone.className)}>
          {value} {tone.mark}
        </span>
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {children ? <div className="flex flex-wrap gap-1">{children}</div> : null}
    </li>
  );
}

/** Deterministic checks. Every problem is a button that selects it in the editor. Platform rows come from the spec. */
export function Checks({
  title,
  body,
  platform,
  platformFields,
  onSelect,
}: {
  title: string;
  body: string;
  platform: Platform;
  platformFields?: unknown;
  onSelect: (field: Field, slot: Slot) => void;
}) {
  const t = useT();
  const platformRows = checkPlatform(platform, body, platformFields);
  const empty = !body.trim();
  const slots = findSlots(body);
  const titleSlots = findSlots(title);
  const phrases = locateAiPhrases(body);
  return (
    <ul className="flex flex-col divide-y text-sm">
      {empty ? <Row label={t("Post")} ok={false} value={t("Empty")} /> : null}
      {platformRows
        .filter((row) => !(empty && row.id === "length"))
        .map((row) => (
          <Row key={row.id} label={t(row.label)} status={row.status} value={t(row.value)} hint={row.hint ? t(row.hint) : undefined} />
        ))}
      <Row label={t("Slots to fill")} ok={slots.length === 0 && !empty} value={empty ? "—" : slots.length ? String(slots.length) : t("None")}>
        {slots.map((slot) => (
          <Chip key={`b${slot.index}`} slot={slot} tone="warn" onClick={() => onSelect("body", slot)} />
        ))}
      </Row>
      {titleSlots.length ? (
        <Row label={t("Slots in the title")} ok={false} value={String(titleSlots.length)}>
          {titleSlots.map((slot) => (
            <Chip key={`t${slot.index}`} slot={slot} tone="warn" onClick={() => onSelect("title", slot)} />
          ))}
        </Row>
      ) : null}
      <Row label={t("AI-sounding phrases")} ok={phrases.length === 0 && !empty} value={empty ? "—" : phrases.length ? String(phrases.length) : t("None")}>
        {phrases.map((slot) => (
          <Chip key={`p${slot.index}`} slot={slot} tone="ai" onClick={() => onSelect("body", slot)} />
        ))}
      </Row>
    </ul>
  );
}

const PRODUCTION = [
  ["check_text", "Text"],
  ["check_media", "Photos or video"],
  ["check_design", "Design"],
] as const;

/** Production checklist: ticks are saved at once and roll back if the save fails. */
export function Production({ projectId, item }: { projectId: string; item: EditorItem }) {
  const t = useT();
  const [checks, setChecks] = useState({ check_text: item.check_text, check_media: item.check_media, check_design: item.check_design });
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string>();

  async function toggle(field: (typeof PRODUCTION)[number][0], value: boolean) {
    setChecks((c) => ({ ...c, [field]: value }));
    setPending(field);
    setError(undefined);
    const result = await updateItem(projectId, item.id, { [field]: value });
    setPending(null);
    if (result.error) {
      setChecks((c) => ({ ...c, [field]: !value }));
      setError(result.error);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      {PRODUCTION.map(([field, label]) => (
        <label key={field} className="flex cursor-pointer items-center gap-2.5 py-1 text-sm">
          <Checkbox checked={checks[field]} disabled={pending === field} onCheckedChange={(v) => toggle(field, v)} />
          {t(label)}
        </label>
      ))}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Details({ item, channel, postUrl }: { item: EditorItem; channel: Channel; postUrl: string | null }) {
  const t = useT();
  const rows: [string, React.ReactNode][] = [
    [t("Channel"), channel ? `${PLATFORMS[channel.platform].label} · ${channel.handle ?? channel.name}` : t("Not set")],
    [t("Language"), LANGUAGE_LABELS[item.language]],
    [t("Created"), formatBrandDateTime(item.created_at)],
    [t("Last saved"), formatBrandDateTime(item.updated_at)],
  ];
  if (item.scheduled_at) rows.push([t("Goes out"), formatBrandDateTime(item.scheduled_at)]);
  if (item.published_at) {
    rows.push([
      t("Published"),
      <>
        {formatBrandDateTime(item.published_at)}
        {postUrl ? (
          <>
            {" · "}
            <a href={postUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
              {t("Open")}
            </a>
          </>
        ) : null}
      </>,
    ]);
  }
  return (
    <dl className="flex flex-col divide-y text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 py-2">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
