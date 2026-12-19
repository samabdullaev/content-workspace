"use client";

import { AlertTriangleIcon, CheckIcon, InfoIcon } from "lucide-react";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { PlatformMark } from "@/components/app/platform-mark";
import { LinkedinPreview, YoutubePreview } from "@/app/(app)/projects/[projectId]/items/[itemId]/platform-previews";
import { CharRing, TelegramBubble } from "@/app/(app)/projects/[projectId]/items/[itemId]/telegram-bubble";
import { TelegramRichText } from "@/app/(app)/projects/[projectId]/items/[itemId]/telegram-rich-text";
import type { ComposerChannel } from "@/app/(app)/projects/[projectId]/new-post-actions";
import { PLATFORMS } from "@/lib/constants";
import { checkPlatform, EMPTY_YOUTUBE_FIELDS, type CheckRow, type YoutubeFields } from "@/lib/platform-specs";
import { toPlain } from "@/lib/telegram-format";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import type { Tab } from "./compose-state";

// Right side of the composer: "All" + one tab per picked channel, each with the platform's preview
// (the editor's own preview components) and the same deterministic checks as the editor's Checks panel.

const STATUS_ICON = { ok: CheckIcon, warn: AlertTriangleIcon, info: InfoIcon } as const;

export function PreviewTabs({
  channels,
  tab,
  onTab,
  customIds,
}: {
  channels: ComposerChannel[];
  tab: Tab;
  onTab: (tab: Tab) => void;
  customIds: Set<string>;
}) {
  const t = useT();
  const tabClass = (on: boolean) =>
    cn(
      "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
      on ? "bg-foreground text-background" : "text-foreground hover:bg-foreground/[0.05]",
    );
  return (
    <div role="tablist" aria-label={t("Preview")} className="flex max-w-full gap-1 overflow-x-auto rounded-full border bg-card p-0.5">
      <button type="button" role="tab" aria-selected={tab === "all"} onClick={() => onTab("all")} className={tabClass(tab === "all")}>
        {t("All")}
      </button>
      {channels.map((c) => (
        <button key={c.id} type="button" role="tab" aria-selected={tab === c.id} onClick={() => onTab(c.id)} className={tabClass(tab === c.id)}>
          <PlatformMark platform={c.platform} channelName={c.name} size={14} />
          <span className="max-w-32 truncate">{c.name}</span>
          {customIds.has(c.id) ? <span className={cn("text-[10px]", tab === c.id ? "text-background/70" : "text-muted-foreground")}>{t("custom")}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** The platform's look for one channel's final text. */
export function ChannelPreview({ channel, body, youtube }: { channel: ComposerChannel | null; body: string; youtube?: YoutubeFields }) {
  const t = useT();
  const platform = channel?.platform ?? "telegram";
  const name = channel?.name ?? t("Your channel");
  const empty = !body.trim();
  if (platform === "linkedin") return <LinkedinPreview name={name} body={empty ? t("Your post shows here.") : body} />;
  if (platform === "youtube") return <YoutubePreview channelName={name} body={body} fields={youtube ?? EMPTY_YOUTUBE_FIELDS} />;
  if (platform === "telegram") {
    return (
      <TelegramBubble channelName={name}>
        {empty ? <p className="text-[14.5px] text-[#8c9aa8]">{t("Your post shows here.")}</p> : <TelegramRichText body={body} />}
      </TelegramBubble>
    );
  }
  return (
    <div className="rounded-2xl border bg-card px-3.5 pt-2.5 pb-3">
      <div className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold">
        <PlatformMark platform={platform} size={16} />
        <span className="truncate">{name}</span>
        <span className="font-normal text-muted-foreground">· {PLATFORMS[platform].label}</span>
      </div>
      <p className={cn("text-[14.5px] leading-relaxed break-words whitespace-pre-line", empty && "text-muted-foreground")}>
        {empty ? t("Your post shows here.") : toPlain(body, { withLinks: true })}
      </p>
      <p className="mt-2 text-[11px] text-muted-foreground">{t("Approximate preview")}</p>
    </div>
  );
}

/** Length ring + the editor's platform checks, as words (never colour alone). */
export function ChannelChecks({ platform, body, youtube }: { platform: ComposerChannel["platform"]; body: string; youtube?: YoutubeFields }) {
  const t = useT();
  const rows = checkPlatform(platform, body, platform === "youtube" ? (youtube ?? EMPTY_YOUTUBE_FIELDS) : undefined);
  const used = platform === "telegram" ? toPlain(body).length : body.length;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <CharRing used={used} max={PLATFORMS[platform].maxChars} />
        <span>
          {t("{platform} limit {count}", { platform: PLATFORMS[platform].label, count: PLATFORMS[platform].maxChars.toLocaleString("en-GB") })}
        </span>
      </div>
      <ul className="flex flex-col gap-1">
        {rows.map((row) => (
          <CheckLine key={row.id} row={row} />
        ))}
      </ul>
    </div>
  );
}

function CheckLine({ row }: { row: CheckRow }) {
  const t = useT();
  const Icon = STATUS_ICON[row.status];
  return (
    <li className="flex items-start gap-2 text-xs">
      <Icon
        aria-hidden="true"
        className={cn("mt-0.5 size-3.5 shrink-0", row.status === "ok" ? "text-[#2f7d4f]" : row.status === "warn" ? "text-destructive" : "text-muted-foreground")}
      />
      <span className="min-w-0 flex-1">
        <span className="font-medium">{t(row.label)}</span>
        <span className="ml-1.5 text-muted-foreground tabular-nums">
          {row.value}
          <span className="sr-only">, {row.status === "ok" ? t("fine") : row.status === "warn" ? t("needs a fix") : t("note")}</span>
        </span>
        {row.hint ? <span className="block text-muted-foreground">{t(row.hint)}</span> : null}
      </span>
    </li>
  );
}

/** "All" tab summary: every channel's state in one glance; a row opens that channel's tab. */
export function AllSummary({
  channels,
  bodyOf,
  customIds,
  youtubeOf,
  onTab,
}: {
  channels: ComposerChannel[];
  bodyOf: (id: string) => string;
  customIds: Set<string>;
  youtubeOf: (id: string) => YoutubeFields | undefined;
  onTab: (tab: Tab) => void;
}) {
  const t = useT();
  return (
    <ul className="flex flex-col gap-1.5" aria-label={t("Channels")}>
      {channels.map((c) => {
        const body = bodyOf(c.id);
        const warnings = checkPlatform(c.platform, body, c.platform === "youtube" ? (youtubeOf(c.id) ?? EMPTY_YOUTUBE_FIELDS) : undefined).filter(
          (r) => r.status === "warn" && (r.id === "length" || r.id === "tg-format" || r.id === "ig-hashtags"),
        );
        const used = c.platform === "telegram" ? toPlain(body).length : body.length;
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onTab(c.id)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl border bg-card px-3 py-2 text-left text-xs transition-colors hover:bg-foreground/[0.03]"
            >
              <PlatformMark platform={c.platform} channelName={c.name} size={16} />
              <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
              <span className="text-muted-foreground">{customIds.has(c.id) ? t("Custom text") : t("Same as all")}</span>
              <span className={cn("tabular-nums", warnings.length ? "font-medium text-destructive" : "text-muted-foreground")}>
                {used}/{PLATFORMS[c.platform].maxChars}
                {warnings.length ? ` · ${t("{count} to fix", { count: warnings.length })}` : ""}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The composer's right column: Adapt with AI, channel tabs, the preview and checks for the open tab. */
export function PreviewPanel({
  picked,
  tab,
  onTab,
  customIds,
  bodyOf,
  youtubeOf,
  onCustom,
  signatureRemoved,
  adapt,
}: {
  picked: ComposerChannel[];
  tab: Tab;
  onTab: (tab: Tab) => void;
  customIds: Set<string>;
  bodyOf: (id: string | null) => string;
  youtubeOf: (id: string) => YoutubeFields | undefined;
  onCustom: (id: string, on: boolean) => void;
  signatureRemoved: (id: string) => boolean;
  adapt: { onClick: () => void; disabled: boolean; busy: boolean } | null;
}) {
  const t = useT();
  const channel = tab === "all" ? null : (picked.find((c) => c.id === tab) ?? null);
  // "All" shows the shared text on the first channel that uses it.
  const shared = picked.find((c) => !customIds.has(c.id)) ?? picked[0] ?? null;
  return (
    <div className="flex min-w-0 flex-col gap-3 border-t bg-muted/30 p-4 md:overflow-y-auto md:border-t-0 md:border-l md:p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t("Preview")}</h3>
        {adapt ? (
          <Button type="button" variant="outline" size="xs" disabled={adapt.disabled} onClick={adapt.onClick} title={t("Writes a custom text for each other channel from your text (1 credit)")}>
            <AiMark className="size-3.5" />
            {adapt.busy ? t("Adapting…") : t("Adapt with AI")}
          </Button>
        ) : null}
      </div>
      {picked.length > 0 ? <PreviewTabs channels={picked} tab={tab} onTab={onTab} customIds={customIds} /> : null}

      {!channel ? (
        <>
          <ChannelPreview channel={shared} body={bodyOf(shared?.id ?? null)} youtube={shared ? youtubeOf(shared.id) : undefined} />
          {picked.length > 0 ? (
            <AllSummary channels={picked} bodyOf={bodyOf} customIds={customIds} youtubeOf={youtubeOf} onTab={onTab} />
          ) : (
            <p className="text-xs text-muted-foreground">{t("Pick channels to see each platform's preview and limits.")}</p>
          )}
        </>
      ) : (
        <>
          <div role="radiogroup" aria-label={t("Text for {channel}", { channel: channel.name })} className="inline-flex w-fit rounded-lg border bg-card p-0.5">
            {([false, true] as const).map((custom) => (
              <button
                key={String(custom)}
                type="button"
                role="radio"
                aria-checked={customIds.has(channel.id) === custom}
                onClick={() => onCustom(channel.id, custom)}
                className={cn(
                  "h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  customIds.has(channel.id) === custom ? "bg-foreground text-background" : "text-foreground hover:bg-foreground/[0.04]",
                )}
              >
                {custom ? t("Custom text") : t("Same as all")}
              </button>
            ))}
          </div>
          {customIds.has(channel.id) ? <p className="text-xs text-muted-foreground">{t("Edit this channel's text on the left.")}</p> : null}
          <ChannelPreview channel={channel} body={bodyOf(channel.id)} youtube={youtubeOf(channel.id)} />
          <ChannelChecks platform={channel.platform} body={bodyOf(channel.id)} youtube={youtubeOf(channel.id)} />
          {signatureRemoved(channel.id) ? <p className="text-xs text-muted-foreground">{t("Signature removed for this channel.")}</p> : null}
        </>
      )}
    </div>
  );
}
