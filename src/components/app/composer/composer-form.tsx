"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { DatePicker, brandTodayIso, formatDay } from "@/components/app/controls/date-picker";
import { SelectField } from "@/components/app/controls/select-field";
import { RepeatPicker } from "@/components/app/repeat-picker";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { EmojiPicker, FormatToolbar, formatShortcut } from "@/app/(app)/projects/[projectId]/items/[itemId]/format-toolbar";
import {
  adaptComposerText,
  composePost,
  newPostOptions,
  type ComposerChannel,
  type NewPostOptions,
} from "@/app/(app)/projects/[projectId]/new-post-actions";
import { RUBRIC_COLOR_STYLES } from "@/lib/constants";
import { REPEAT_KINDS, ruleLabel, weekdayOf, type RepeatRule } from "@/lib/recurrence";
import { signatureFor } from "@/lib/signatures";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import {
  EMPTY_STATE,
  NO_CHANNEL,
  activeSignature,
  editTarget,
  finalBody,
  hasText,
  isCustom,
  type ComposeState,
  type Tab,
} from "./compose-state";
import { ChannelChips, SignatureNotes, type SignatureNote } from "./composer-parts";
import { PreviewPanel } from "./composer-preview";

const FIELD_ID = "composer-text";

/**
 * Write once, customise per channel: the New post composer. Left: title, text (formatting + emoji),
 * notes for the AI, pillar, channels, date and repeat. Right: live preview per channel with checks.
 * Saves one post plus a version per extra channel (composePost); "Adapt with AI" fills custom texts first.
 */
export function ComposerForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const [options, setOptions] = useState<NewPostOptions | null>(null);

  useEffect(() => {
    let live = true;
    newPostOptions(projectId).then(
      (o) => live && setOptions(o),
      () => live && setOptions({ rubrics: [], channels: [], signatures: [] }),
    );
    return () => {
      live = false;
    };
  }, [projectId]);

  if (!options) {
    return (
      <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_380px] md:p-5" aria-busy="true">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-48 rounded-lg" />
          <Skeleton className="h-20 rounded-lg" />
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }
  return <Composer projectId={projectId} options={options} onDone={onDone} />;
}

function Composer({ projectId, options, onDone }: { projectId: string; options: NewPostOptions; onDone: () => void }) {
  const router = useRouter();
  const t = useT();
  const { channels: brandChannels, rubrics, signatures } = options;
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [rubricId, setRubricId] = useState("");
  // A brand with one channel starts on it; otherwise the pillar picks it until channels are chosen by hand.
  const [channelIds, setChannelIds] = useState<string[]>(brandChannels.length === 1 ? [brandChannels[0].id] : []);
  const channelsTouched = useRef(false);
  const [state, setState] = useState<ComposeState>(EMPTY_STATE);
  const [tab, setTab] = useState<Tab>("all");
  const [date, setDate] = useState("");
  const [today] = useState(brandTodayIso);
  const [repeat, setRepeat] = useState(false);
  const [rule, setRule] = useState<RepeatRule>({ every: "week", weekdays: [], weeks: 4 });
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"save" | "write" | "adapt" | null>(null);

  const picked = useMemo(
    () => channelIds.flatMap((id) => brandChannels.filter((c) => c.id === id)),
    [channelIds, brandChannels],
  );
  const customIds = useMemo(() => new Set(channelIds.filter((id) => isCustom(state, id))), [channelIds, state]);
  const activeTab: Tab = tab !== "all" && channelIds.includes(tab) ? tab : "all";
  const target = editTarget(state, activeTab);
  const targetChannel = target === "all" ? null : (picked.find((c) => c.id === target) ?? null);
  const editedText = target === "all" ? state.text : state.custom[target];
  const written = hasText(state, channelIds);
  const startsOn = date || today;
  // Telegram formatting only matters when the edited text goes to Telegram (or nowhere yet).
  const formatting =
    target === "all" ? picked.length === 0 || picked.some((c) => c.platform === "telegram" && !customIds.has(c.id)) : targetChannel?.platform === "telegram";

  function setText(next: string) {
    setState((s) => (target === "all" ? { ...s, text: next } : { ...s, custom: { ...s.custom, [target]: next } }));
  }

  function pickRubric(id: string) {
    setRubricId(id);
    if (channelsTouched.current) return;
    const channel = rubrics.find((r) => r.id === id)?.channel_id;
    setChannelIds(channel ? [channel] : brandChannels.length === 1 ? [brandChannels[0].id] : []);
  }

  function toggleChannel(id: string) {
    channelsTouched.current = true;
    setChannelIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  function setCustom(channelId: string, on: boolean) {
    setState((s) => {
      const custom = { ...s.custom };
      if (on) custom[channelId] = s.text;
      else delete custom[channelId];
      return { ...s, custom };
    });
  }

  function toggleSignature(keys: string[], on: boolean) {
    setState((s) => {
      const off = { ...s.signatureOff };
      for (const key of keys) off[key] = !on;
      return { ...s, signatureOff: off };
    });
  }

  function toggleRepeat(on: boolean) {
    setRepeat(on);
    if (on && rule.weekdays.length === 0) setRule({ ...rule, weekdays: [weekdayOf(startsOn)] });
  }

  /** Signatures for the text in the field: grouped by signature, with the channels they go to. */
  const signatureNotes: SignatureNote[] = useMemo(() => {
    const keys: { key: string; channel: ComposerChannel | null }[] =
      target === "all"
        ? picked.length === 0
          ? [{ key: NO_CHANNEL, channel: null }]
          : picked.filter((c) => !customIds.has(c.id)).map((c) => ({ key: c.id, channel: c }))
        : [{ key: target, channel: targetChannel }];
    const groups = new Map<string, SignatureNote>();
    for (const { key, channel } of keys) {
      const signature = signatureFor(signatures, channel?.id ?? null);
      if (!signature) continue;
      const on = !state.signatureOff[key];
      const id = `${signature.id}:${on}`;
      const group = groups.get(id) ?? { signature, on, keys: [], where: "" };
      group.keys.push(key);
      groups.set(id, group);
    }
    return [...groups.values()].map((g) => ({
      ...g,
      where:
        g.keys[0] === NO_CHANNEL
          ? t("added at the end")
          : t("added to {channels}", { channels: g.keys.map((k) => picked.find((c) => c.id === k)?.name ?? "").join(", ") }),
    }));
  }, [target, targetChannel, picked, customIds, signatures, state.signatureOff, t]);

  function adapt() {
    const [first, ...others] = channelIds;
    if (!state.text.trim()) {
      setError(t("Write the text for all channels first, then adapt it."));
      return;
    }
    if (!title.trim()) {
      setError(t("Give the post a title first."));
      return;
    }
    const before = state.custom;
    setBusy("adapt");
    startTransition(async () => {
      setError(undefined);
      const res = await adaptComposerText(projectId, {
        title: title.trim(),
        raw_input: notes.trim() || null,
        rubric_id: rubricId || null,
        body: state.text,
        channel_id: first ?? null,
        targets: others,
      });
      setBusy(null);
      if (res.error || !res.versions) {
        setError(res.error ?? t("Couldn't adapt the text. Try again."));
        return;
      }
      const versions = res.versions;
      setState((s) => ({
        ...s,
        custom: { ...s.custom, ...Object.fromEntries(versions.map((v) => [v.channel_id, v.body])) },
        youtube: { ...s.youtube, ...Object.fromEntries(versions.flatMap((v) => (v.youtube ? [[v.channel_id, v.youtube]] : []))) },
      }));
      if (versions[0]) setTab(versions[0].channel_id);
      toast.success(t(versions.length === 1 ? "Custom text written for {count} channel" : "Custom text written for {count} channels", { count: versions.length }), {
        description: t("Check each tab before saving."),
        action: { label: t("Undo"), onClick: () => setState((s) => ({ ...s, custom: before })) },
      });
    });
  }

  function save(next: "save" | "write") {
    const name = title.trim();
    if (!name) {
      setError(t("Give the post a title."));
      return;
    }
    if (repeat && REPEAT_KINDS[rule.every ?? "week"].usesWeekdays && rule.weekdays.length === 0) {
      setError(t("Pick at least one day to repeat on."));
      return;
    }
    const ids: (string | null)[] = channelIds.length ? channelIds : [null];
    const versions = ids.map((id) => ({
      channel_id: id,
      body: finalBody(state, signatures, id),
      youtube: id ? (state.youtube[id] ?? null) : null,
    }));
    setBusy(next);
    startTransition(async () => {
      setError(undefined);
      const result = await composePost(projectId, {
        title: name,
        raw_input: notes.trim() || null,
        rubric_id: rubricId || null,
        planned_for: date || null,
        versions,
        ...(repeat ? { repeat: rule } : {}),
      });
      setBusy(null);
      if (result.error || !result.id) {
        setError(result.error ?? t("Couldn't save the post. Try again."));
        return;
      }
      const href = `/projects/${projectId}/items/${result.id}`;
      const saved =
        versions.length > 1
          ? t(written ? "Draft saved for {count} channels" : "Idea saved for {count} channels", { count: versions.length })
          : t(written ? "Draft saved" : "Idea saved");
      const what = repeat
        ? `${saved}, ↻ ${t("{rule} ({count} posts)", { rule: ruleLabel(rule), count: result.count ?? 1 })}`
        : `${saved}${date ? ` · ${formatDay(date)}` : ` · ${t("no date yet")}`}`;
      onDone();
      if (next === "write") {
        toast.success(what);
        router.push(href);
      } else {
        toast.success(what, { action: { label: t("Open"), onClick: () => router.push(href) } });
      }
    });
  }

  const previewBody = (id: string | null) => finalBody(state, signatures, id);

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        save("save");
      }}
    >
      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_400px] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden">
        {/* ---------- write ---------- */}
        <div className="flex min-w-0 flex-col gap-3 p-4 md:overflow-y-auto md:p-5">
          <Input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("What's the post about?")}
            aria-label={t("Title or idea")}
            maxLength={200}
            disabled={pending}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("Channels")}</span>
            <ChannelChips channels={brandChannels} selected={channelIds} onToggle={toggleChannel} projectId={projectId} disabled={pending} />
          </div>
          <div className="flex flex-col overflow-hidden rounded-xl border bg-card focus-within:ring-3 focus-within:ring-ring/30">
            <div className="flex flex-wrap items-center gap-2 border-b px-2 py-1">
              <span className="pl-1 text-xs font-medium">
                {target === "all" ? (
                  customIds.size > 0 ? t("Text for the other channels") : t("Text for all channels")
                ) : (
                  t("Custom text for {channel}", { channel: targetChannel?.name ?? "" })
                )}
              </span>
              <span className="ml-auto flex items-center">
                {formatting ? <FormatToolbar fieldId={FIELD_ID} onChange={setText} /> : <EmojiPicker fieldId={FIELD_ID} onChange={setText} />}
              </span>
            </div>
            <Textarea
              id={FIELD_ID}
              value={editedText}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (formatting) formatShortcut(e, setText);
              }}
              placeholder={t("Write the post, or leave it empty and save the idea.")}
              aria-label={target === "all" ? t("Post text") : t("Custom text for {channel}", { channel: targetChannel?.name ?? "" })}
              rows={7}
              maxLength={20_000}
              disabled={pending}
              className="max-h-[45svh] min-h-36 resize-none rounded-none border-0 bg-transparent px-3 py-2.5 text-[14.5px] leading-relaxed shadow-none focus-visible:ring-0 md:text-[14.5px] dark:bg-transparent"
            />
            {target !== "all" ? (
              <div className="border-t px-3 py-1.5">
                <Button type="button" variant="ghost" size="xs" onClick={() => setCustom(target, false)}>
                  {t("Use the text for all channels instead")}
                </Button>
              </div>
            ) : null}
          </div>
          <SignatureNotes notes={signatureNotes} onToggle={toggleSignature} projectId={projectId} />
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("Notes for the AI (optional): facts, links, the angle you want")}
            aria-label={t("Notes for the AI")}
            rows={2}
            maxLength={20_000}
            disabled={pending}
            className="max-h-40"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <SelectField
              aria-label={t("Pillar")}
              value={rubricId}
              onValueChange={pickRubric}
              placeholder={t("No pillar")}
              disabled={pending}
              options={[
                { value: "", label: t("No pillar") },
                ...rubrics.map((r) => ({
                  value: r.id,
                  label: r.name,
                  dotClassName: cn(RUBRIC_COLOR_STYLES[r.color].className, "ring-1 ring-foreground/15"),
                })),
              ]}
            />
            <DatePicker aria-label={t("Planned date")} value={date} onChange={setDate} placeholder={t("No date")} clearable />
          </div>
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <Switch checked={repeat} onCheckedChange={toggleRepeat} aria-label={t("Repeat")} disabled={pending} />
            {t("Repeat")}
            {repeat ? <span className="text-xs text-muted-foreground">↻ {ruleLabel(rule)}</span> : null}
          </label>
          {repeat ? (
            <div className="rounded-xl border bg-muted/40 p-3">
              <RepeatPicker value={rule} onChange={setRule} startsOn={startsOn} />
              <p className="mt-2 text-xs text-muted-foreground">{t("The first post is this one; the others are planned as ideas with the same channels.")}</p>
            </div>
          ) : null}
        </div>

        <PreviewPanel
          picked={picked}
          tab={activeTab}
          onTab={setTab}
          customIds={customIds}
          bodyOf={previewBody}
          youtubeOf={(id) => state.youtube[id]}
          onCustom={setCustom}
          signatureRemoved={(id) => !activeSignature(state, signatures, id) && Boolean(signatureFor(signatures, id))}
          adapt={channelIds.length > 1 ? { onClick: adapt, disabled: pending || !state.text.trim(), busy: busy === "adapt" } : null}
        />
      </div>

      {/* ---------- footer ---------- */}
      <div className="flex flex-col gap-2 border-t bg-popover p-3 sm:flex-row sm:items-center sm:justify-between md:px-5">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : (
          <span className="hidden text-xs text-muted-foreground sm:block">
            {channelIds.length > 1 ? t("One post, {count} channel versions", { count: channelIds.length }) : t("Enter in the title saves")}
          </span>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="submit" variant="outline" disabled={pending}>
            {busy === "save" ? t("Saving…") : written ? t("Save draft") : t("Save idea")}
          </Button>
          <Button type="button" disabled={pending} onClick={() => save("write")}>
            <AiMark className="size-4" />
            {busy === "write" ? t("Opening…") : written ? t("Save & open editor") : t("Write drafts with AI")}
          </Button>
        </div>
      </div>
    </form>
  );
}
