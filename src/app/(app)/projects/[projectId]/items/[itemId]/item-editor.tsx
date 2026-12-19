"use client";

import { ActivityList } from "@/components/collab/activity-list";
import { useT } from "@/components/i18n/i18n-provider";
import { CommentsPanel } from "@/components/collab/comments-panel";
import { ShareForReviewButton } from "@/components/collab/share-for-review-button";
import { QueueButton } from "@/components/app/queue-button";
import { BrainCheck } from "./ai/brain-check";
import { HookLab } from "./ai/hook-lab";
import { RewriteMenu } from "./ai/rewrite-menu";
import { ScriptSwitch } from "./ai/script-switch";
import { SnippetPicker } from "../../library/snippet-picker";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { DatePicker } from "@/components/app/controls/date-picker";
import { PlatformMark } from "@/components/app/platform-mark";
import { AiMark, TelegramMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { findAiPhrases, findSlots, type Slot } from "@/lib/ai/style";
import { itemReason } from "@/lib/item-reason";
import {
  LANGUAGE_LABELS,
  PLATFORMS,
  RUBRIC_COLOR_STYLES,
  STATUS_STYLES,
} from "@/lib/constants";
import {
  PLATFORM_COMPOSE_URLS,
  publishedChanges,
  readTelegramFields,
  readYoutubeFields,
} from "@/lib/platform-specs";
import { toPlain } from "@/lib/telegram-format";
import { cn } from "@/lib/utils";
import {
  cancelSchedule,
  chooseOption,
  draftOptions,
  learnFromEdit,
  moveStatus,
  publishNow,
  recordAppliedFix,
  schedulePost,
  updateItem,
  updatePublished,
} from "./actions";
import { DraftCards, DraftSkeletons, PickedStrip } from "./draft-compare";
import { FormatToolbar, formatShortcut } from "./format-toolbar";
import { copyPlain, MarkPosted } from "./mark-posted";
import { LinkedinPreview, YoutubePreview } from "./platform-previews";
import { TelegramOptions } from "./telegram-options";
import { TelegramRichText } from "./telegram-rich-text";
import {
  currentStep,
  formatBrandDateTime,
  formatBrandTime,
  OPTION_STYLES,
  selectInField,
  telegramPostUrl,
  type BrandChannel,
  type Channel,
  type EditorItem,
  type Option,
  type Rubric,
  type Rule,
  type Status,
  type Versions,
} from "./editor-utils";
import { RepeatControl, type Recurrence } from "./repeat-control";
import { RuleSuggestions } from "./rule-suggestions";
import { SchedulePanel } from "./schedule-panel";
import { Checks, Details, Production } from "./side-rail";
import { StepBar } from "./step-bar";
import { CharRing, Kbd, TelegramBubble } from "./telegram-bubble";
import { useAutosave, type SaveState } from "./use-autosave";
import { AdaptPanel, VersionsStrip } from "./versions";
import { YoutubeFields } from "./youtube-fields";

export type { EditorItem } from "./editor-utils";

type Result = { error?: string };
type Action = {
  label: string;
  onClick?: () => void;
  href?: string;
  pending?: boolean;
  pendingLabel?: string;
  disabled?: boolean;
  kbd?: string;
};
type Confirm = { kind: "pick"; option: Option } | { kind: "regenerate" } | null;

const LOCKED: Status[] = ["scheduled", "published", "archived"];
const field = (id: string) =>
  document.getElementById(id) as HTMLTextAreaElement | null;
const UNSAVED =
  "Your text isn't saved yet, so nothing changed. Press Retry next to the save status.";

/** Per-action pending and error state, so one slow action never freezes the others. */
function useActions() {
  const t = useT();
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const run = useCallback(
    async <T extends Result>(
      name: string,
      fn: () => Promise<T>,
    ): Promise<T | null> => {
      setPending((p) => ({ ...p, [name]: true }));
      setErrors((e) => ({ ...e, [name]: undefined }));
      try {
        const result = await fn();
        if (result.error) {
          setErrors((e) => ({ ...e, [name]: result.error }));
          return null;
        }
        return result;
      } catch (err) {
        console.error(`${name} failed:`, err);
        setErrors((e) => ({
          ...e,
          [name]: t("Something went wrong. Try again."),
        }));
        return null;
      } finally {
        setPending((p) => ({ ...p, [name]: false }));
      }
    },
    [t],
  );
  const clear = useCallback(
    (name: string) => setErrors((e) => ({ ...e, [name]: undefined })),
    [],
  );
  return { pending, errors, run, clear };
}

function SaveIndicator({
  state,
  savedAt,
  onRetry,
}: {
  state: SaveState;
  savedAt: string;
  onRetry: () => void;
}) {
  const t = useT();
  if (state.kind === "error") {
    return (
      <span
        className="flex items-center gap-1 text-xs text-destructive"
        role="alert"
      >
        {t("Not saved")}
        <Button size="xs" variant="ghost" onClick={onRetry}>
          {t("Retry")}
        </Button>
      </span>
    );
  }
  const text =
    state.kind === "saving"
      ? t("Saving…")
      : state.kind === "dirty"
        ? t("Editing…")
        : t("Saved · {time}", { time: formatBrandTime(state.at ?? savedAt) });
  return (
    <span
      className="text-xs whitespace-nowrap text-muted-foreground"
      aria-live="polite"
    >
      {text}
    </span>
  );
}

function ActionButton({
  action,
  primary,
}: {
  action: Action;
  primary?: boolean;
}) {
  const variant = primary ? "default" : "ghost";
  if (action.href) {
    return (
      <Button
        variant={variant}
        nativeButton={false}
        render={
          action.href.startsWith("http") ? (
            <a href={action.href} target="_blank" rel="noreferrer" />
          ) : (
            <Link href={action.href} />
          )
        }
      >
        {action.label}
      </Button>
    );
  }
  return (
    <Button
      variant={variant}
      disabled={action.disabled || action.pending}
      onClick={action.onClick}
    >
      {action.pending
        ? (action.pendingLabel ?? `${action.label}…`)
        : action.label}
      {action.kbd && !action.pending ? <Kbd>{action.kbd}</Kbd> : null}
    </Button>
  );
}

/** Telegram posts preview as a Telegram bubble; other platforms get a plain card with their mark. */
function PostFrame({
  platform,
  channelName,
  time,
  buttons,
  pinned,
  silent,
  children,
}: {
  platform: keyof typeof PLATFORMS;
  channelName: string;
  time?: string;
  buttons?: { text: string; url: string }[];
  pinned?: boolean;
  silent?: boolean;
  children: React.ReactNode;
}) {
  const t = useT();
  if (platform === "telegram") {
    return (
      <TelegramBubble
        channelName={channelName}
        time={time}
        buttons={buttons}
        pinned={pinned}
        silent={silent}
      >
        {children}
      </TelegramBubble>
    );
  }
  return (
    <div className="rounded-2xl border bg-card px-3.5 pt-2.5 pb-3">
      <div className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold">
        <PlatformMark platform={platform} size={16} />
        <span className="truncate">{channelName}</span>
        <span className="font-normal text-muted-foreground">
          · {platform === "youtube" ? t("Description") : PLATFORMS[platform].label}
        </span>
      </div>
      {children}
    </div>
  );
}

export function ItemEditor({
  projectId,
  item,
  options,
  proposedRules,
  rubric,
  channel,
  versions,
  brandChannels,
  canEdit,
  recurrence,
}: {
  projectId: string;
  item: EditorItem;
  options: Option[];
  proposedRules: Rule[];
  rubric: Rubric;
  channel: Channel;
  versions: Versions;
  brandChannels: BrandChannel[];
  canEdit: boolean;
  recurrence: Recurrence;
}) {
  const t = useT();
  const [title, setTitle] = useState(item.title);
  const [notes, setNotes] = useState(item.raw_input ?? "");
  const [body, setBody] = useState(item.body ?? "");
  const [focusedRaw, setFocused] = useState(1);
  const [notesOpen, setNotesOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [learnNote, setLearnNote] = useState<string>();
  const [postUrl, setPostUrl] = useState<string | null>(null);
  const [youtubeFields, setYoutubeFields] = useState(() =>
    readYoutubeFields(item.platform_fields),
  );
  const [telegramFields, setTelegramFields] = useState(() =>
    readTelegramFields(item.platform_fields),
  );
  const [view, setView] = useState<"write" | "preview">("write");
  const { pending, errors, run, clear } = useActions();

  const save = useCallback(
    (fields: Parameters<typeof updateItem>[2]) =>
      updateItem(projectId, item.id, fields),
    [projectId, item.id],
  );
  const autosave = useAutosave(save);
  const { flush } = autosave;

  useEffect(() => {
    if (autosave.state.kind !== "error") return;
    toast.error(t("Couldn't save: {error}", { error: autosave.state.error ?? "" }), {
      id: "autosave",
      action: { label: t("Retry"), onClick: () => void flush() },
    });
  }, [autosave.state, flush, t]);

  const platform = channel?.platform ?? "telegram";
  const channelName = channel?.name ?? t("Your channel");
  const status = item.status;
  const chosen = options.find((o) => o.chosen);
  const focused = Math.max(0, Math.min(focusedRaw, options.length - 1));
  const step = currentStep(status, options, body);
  const edited = Boolean(chosen) && body.trim() !== chosen!.body.trim();
  const editable = !LOCKED.includes(status);
  const slots = findSlots(body);
  const phrases = findAiPhrases(body);
  const url = postUrl ?? telegramPostUrl(channel, item.external_post_id);
  const telegramReady =
    channel?.platform === "telegram" && Boolean(channel.external_id);
  // A post Postbrain sent to Telegram stays editable: changes go out with "Update in Telegram".
  const liveEdit =
    status === "published" &&
    telegramReady &&
    Boolean(item.external_post_id) &&
    canEdit;
  const textEditable = editable || liveEdit;
  const liveChanges = liveEdit
    ? publishedChanges(
        {
          body,
          platform_fields: telegramFields,
          published_body: item.published_body,
          published_buttons: item.published_buttons,
        },
        { body: item.body ?? "", platform_fields: item.platform_fields },
      )
    : null;
  const liveChanged = Boolean(liveChanges?.text || liveChanges?.buttons);
  const showPreview = view === "preview" || !textEditable;
  const visibleLength =
    platform === "telegram" ? toPlain(body).length : body.length;

  function changeBody(next: string) {
    setBody(next);
    autosave.queue({ body: next });
  }
  const showCompare =
    !pending.draft && options.length > 0 && (step === 1 || compareOpen);

  // ---------- actions ----------
  function writeDrafts() {
    setConfirm(null);
    void run("draft", async () => {
      await flush();
      return draftOptions(projectId, item.id, notes);
    }).then((r) => {
      if (!r) return;
      setFocused(1);
      setCompareOpen(true);
    });
  }

  function requestDrafts() {
    if (options.length > 0) setConfirm({ kind: "regenerate" });
    else writeDrafts();
  }

  function applyPick(option: Option) {
    setConfirm(null);
    void run("pick", async () => {
      // The server writes the picked draft as the body, so a queued body save must not overwrite it.
      autosave.discard("body");
      await flush();
      return chooseOption(projectId, item.id, option.id);
    }).then((r) => {
      if (!r) return;
      setBody(option.body);
      setCompareOpen(false);
      requestAnimationFrame(() => field("body")?.focus());
    });
  }

  function pick(option: Option) {
    if (body.trim() && body !== option.body && (!chosen || edited))
      setConfirm({ kind: "pick", option });
    else applyPick(option);
  }

  function learn() {
    setLearnNote(undefined);
    void run("learn", async () => {
      if (!(await flush())) return { error: t(UNSAVED) };
      return learnFromEdit(projectId, item.id);
    }).then((r) => {
      if (!r) return;
      const n = r.proposed ?? 0;
      setLearnNote(
        n
          ? t(n > 1 ? "{count} new rules from your edit, below." : "{count} new rule from your edit, below.", { count: n })
          : (r.skipped ?? t("Nothing general to learn from this edit.")),
      );
    });
  }

  function move(to: Status) {
    const from = status;
    void run("move", async () => {
      if (!(await flush())) return { error: t(UNSAVED) };
      return moveStatus(projectId, item.id, from, to);
    }).then((r) => {
      // Learning runs once, when the post leaves editing, and only if the text was changed.
      if (
        r &&
        (from === "drafting" || from === "idea") &&
        (to === "in_review" || to === "approved") &&
        edited
      )
        learn();
    });
  }

  function approveOrFill() {
    if (slots.length)
      selectInField(field("body"), slots[0].index, slots[0].text.length);
    else move("approved");
  }

  function publish() {
    void run("publish", async () => {
      if (!(await flush())) return { error: t(UNSAVED) };
      return publishNow(projectId, item.id);
    }).then((r) => {
      if (r?.url) setPostUrl(r.url);
      if (r?.note) toast.warning(r.note, { duration: 12_000 });
    });
  }

  function updateLive() {
    void run("publish", async () => {
      if (!(await flush())) return { error: t(UNSAVED) };
      return updatePublished(projectId, item.id);
    }).then((r) => {
      if (r) toast.success(t("Updated in Telegram."));
    });
  }

  function schedule(iso: string) {
    void run("schedule", async () => {
      if (!(await flush())) return { error: t(UNSAVED) };
      if (status === "scheduled") {
        const cancelled = await cancelSchedule(projectId, item.id);
        if (cancelled.error) return cancelled;
      }
      return schedulePost(projectId, item.id, iso);
    }).then((r) => {
      if (r) setScheduleOpen(false);
    });
  }

  function cancel() {
    const previous = item.scheduled_at;
    void run("cancel", () => cancelSchedule(projectId, item.id)).then((r) => {
      if (!r) return;
      toast(t("Schedule cancelled"), {
        duration: 10_000,
        action: previous
          ? {
              label: t("Undo"),
              onClick: () =>
                void run("schedule", () =>
                  schedulePost(projectId, item.id, previous),
                ),
            }
          : undefined,
      });
    });
  }

  function copyAndOpen() {
    // Plain text: these platforms have no formatting, so links go as "label (url)".
    void copyPlain(body, platform, t);
    const compose = PLATFORM_COMPOSE_URLS[platform];
    if (compose) window.open(compose, "_blank", "noopener,noreferrer");
  }

  function selectProblem(target: "body" | "title", slot: Slot) {
    selectInField(
      field(target === "body" ? "body" : "post-title"),
      slot.index,
      slot.text.length,
    );
  }

  function openStep(index: number) {
    if (index === 0) setNotesOpen(true);
    if (index === 1) setCompareOpen(true);
    const target = ["notes", "drafts", "edit"][index];
    if (target)
      requestAnimationFrame(() =>
        document
          .getElementById(target)
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
  }

  // ---------- the one next action ----------
  let primary: Action | null = null;
  const secondary: Action[] = [];
  let note: React.ReactNode = null;
  const fillLabel = t(slots.length === 1 ? "Fill {count} slot to approve" : "Fill {count} slots to approve", { count: slots.length });

  if (status === "archived") {
    note = t("Archived. Restore it from Plan to keep working on it.");
  } else if (step === 0) {
    primary = {
      label: t("Write 3 drafts"),
      onClick: requestDrafts,
      pending: pending.draft,
      pendingLabel: t("Writing…"),
      kbd: "⌘⏎",
    };
  } else if (step === 1) {
    const option = options[focused];
    primary = {
      label: t("Use {draft}", { draft: t(OPTION_STYLES[option.label].label) }),
      onClick: () => pick(option),
      pending: pending.pick,
      kbd: "⏎",
    };
    secondary.push({
      label: t("Write new drafts"),
      onClick: requestDrafts,
      pending: pending.draft,
      pendingLabel: t("Writing…"),
    });
  } else if (status === "idea" || status === "drafting") {
    primary = {
      label: t("Send for review"),
      onClick: () => move("in_review"),
      pending: pending.move,
      disabled: !body.trim(),
      kbd: "⌘⏎",
    };
    secondary.push({
      label: slots.length ? fillLabel : t("Approve now"),
      onClick: approveOrFill,
      pending: pending.move,
      disabled: !body.trim(),
    });
  } else if (status === "in_review") {
    primary = {
      label: slots.length ? fillLabel : t("Approve"),
      onClick: approveOrFill,
      pending: pending.move,
      disabled: !body.trim(),
      kbd: "⌘⏎",
    };
    secondary.push({
      label: t("Back to drafting"),
      onClick: () => move("drafting"),
      pending: pending.move,
    });
  } else if (status === "approved") {
    if (telegramReady) {
      primary = {
        label: t("Publish now"),
        onClick: publish,
        pending: pending.publish,
        pendingLabel: t("Publishing…"),
        kbd: "⌘⏎",
      };
      secondary.push({
        label: t("Schedule…"),
        onClick: () => setScheduleOpen((o) => !o),
      });
    } else if (channel && channel.platform !== "telegram") {
      primary = {
        label: PLATFORM_COMPOSE_URLS[channel.platform]
          ? t("Copy & open {platform}", { platform: PLATFORMS[channel.platform].label })
          : t("Copy text"),
        onClick: copyAndOpen,
        kbd: "⌘⏎",
      };
      note = t("Post it, then paste the live link above to mark it posted.");
    } else if (channel) {
      primary = {
        label: t("Connect channel"),
        href: `/projects/${projectId}/channels`,
      };
      note = t("Connect {channel} to publish.", { channel: channel.handle ?? channel.name });
    } else {
      note = t("This post has no channel. Set one on Plan to publish.");
    }
    secondary.push({
      label: t("Back to drafting"),
      onClick: () => move("drafting"),
      pending: pending.move,
    });
  } else if (status === "scheduled") {
    note = item.scheduled_at
      ? t("◕ Goes out {date} (Tashkent)", { date: formatBrandDateTime(item.scheduled_at) })
      : t("Publishing now…");
    if (item.scheduled_at) {
      primary = {
        label: t("Reschedule"),
        onClick: () => setScheduleOpen((o) => !o),
      };
      secondary.push({
        label: t("Cancel schedule"),
        onClick: cancel,
        pending: pending.cancel,
        pendingLabel: t("Cancelling…"),
      });
    }
  } else if (status === "published") {
    note = (
      <span className="text-[#18794e]">
        {t("✓ Published")}
        {item.published_at ? ` ${formatBrandDateTime(item.published_at)}` : ""}
      </span>
    );
    if (liveEdit && liveChanged) {
      primary = {
        label: t("Update in Telegram"),
        onClick: updateLive,
        pending: pending.publish,
        pendingLabel: t("Updating…"),
        kbd: "⌘⏎",
      };
      if (url) secondary.push({ label: t("View on Telegram"), href: url });
    } else if (url) {
      primary = { label: t("View on Telegram"), href: url };
    } else if (item.published_url && channel) {
      primary = {
        label: t("View on {platform}", { platform: PLATFORMS[channel.platform].label }),
        href: item.published_url,
      };
    }
  }

  const barError =
    errors.draft ??
    errors.move ??
    errors.publish ??
    errors.schedule ??
    errors.cancel;

  // ---------- keyboard ----------
  const keys = useRef({
    primary,
    step,
    showCompare,
    options,
    focused,
    flush,
    pick,
  });
  useEffect(() => {
    keys.current = {
      primary,
      step,
      showCompare,
      options,
      focused,
      flush,
      pick,
    };
  });
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const k = keys.current;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void k.flush();
        return;
      }
      if (mod && e.key === "Enter") {
        if (k.primary?.onClick && !k.primary.disabled && !k.primary.pending) {
          e.preventDefault();
          k.primary.onClick();
        }
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        mod ||
        e.altKey ||
        target?.closest(
          "input, textarea, select, [contenteditable=true], [role=dialog], [role=listbox]",
        )
      )
        return;
      if (!k.showCompare) return;
      const n = Number(e.key);
      if (n >= 1 && n <= k.options.length) {
        e.preventDefault();
        setFocused(n - 1);
      } else if (
        e.key === "Enter" &&
        !target?.closest("button, a, [role=button]")
      ) {
        const option = k.options[k.focused];
        if (option && !option.chosen) {
          e.preventDefault();
          k.pick(option);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const status_ = STATUS_STYLES[status];
  const reason = itemReason({
    status,
    raw_input: notes,
    scheduled_at: item.scheduled_at,
    draft_options: options,
  });
  const showRail = step >= 2;

  return (
    <div className="flex flex-col gap-5">
      {/* ---------- header ---------- */}
      <header className="flex flex-col gap-3">
        <Link
          href={`/projects/${projectId}/plan`}
          className="w-fit text-sm text-muted-foreground hover:text-foreground"
        >
          ← {t("Plan")}
        </Link>
        <Textarea
          id="post-title"
          aria-label={t("Post title")}
          rows={1}
          maxLength={200}
          value={title}
          readOnly={!editable}
          onChange={(e) => {
            const value = e.target.value.replace(/\n/g, " ");
            setTitle(value);
            if (value.trim()) autosave.queue({ title: value.trim() });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          onBlur={() => void flush()}
          className="min-h-0 resize-none rounded-lg border-transparent bg-transparent px-1 py-0.5 -mx-1 font-heading text-2xl leading-snug font-semibold tracking-tight shadow-none hover:border-border focus-visible:border-input focus-visible:bg-card md:text-2xl dark:bg-transparent"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium",
              status_.className,
            )}
          >
            {status_.symbol} {t(status_.label)}
          </span>
          {rubric ? (
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-semibold uppercase",
                RUBRIC_COLOR_STYLES[rubric.color].className,
              )}
            >
              {rubric.name}
            </span>
          ) : null}
          <span className="flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs">
            {platform === "telegram" ? (
              <TelegramMark className="size-3.5" />
            ) : channel ? (
              <PlatformMark platform={channel.platform} size={14} />
            ) : null}
            {channel ? (channel.handle ?? channel.name) : t("No channel")}
          </span>
          <span className="rounded-full border bg-card px-2.5 py-1 text-xs">
            {LANGUAGE_LABELS[item.language]}
          </span>
          <DatePicker
            aria-label={t("Planned date")}
            defaultValue={item.planned_for ?? ""}
            placeholder={t("Plan a date")}
            onChange={(iso) =>
              void run("planned", () =>
                updateItem(projectId, item.id, { planned_for: iso || null }),
              )
            }
            size="sm"
          />
          {errors.planned ? (
            <span className="text-xs text-destructive">{errors.planned}</span>
          ) : null}
          <RepeatControl
            projectId={projectId}
            itemId={item.id}
            plannedFor={item.planned_for}
            recurrence={recurrence}
            canRepeat={canEdit && editable && !item.parent_id}
            canStop={canEdit}
          />
        </div>
        <VersionsStrip
          projectId={projectId}
          currentId={item.id}
          versions={versions}
          brandChannels={brandChannels}
        />
        <StepBar step={step} reason={reason} onOpen={openStep} />
      </header>

      <div
        className={cn(
          "grid items-start gap-5",
          showRail && "xl:grid-cols-[minmax(0,1fr)_340px]",
        )}
      >
        <div className="flex min-w-0 flex-col gap-4">
          {item.publish_error && status === "published" ? (
            <div
              role="status"
              className="rounded-2xl border border-[#f3dfb3] bg-[#fff8e8] px-4 py-3 text-sm text-[#7a5200]"
            >
              {item.publish_error}
            </div>
          ) : null}
          {item.publish_error && status === "approved" ? (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#f5c2c0] bg-[#fdeceb] px-4 py-3 text-sm text-[#9b1c1c]"
            >
              <span className="min-w-0 flex-1">
                <b className="font-semibold">{t("Didn't go out.")}</b>{" "}
                {item.publish_error}
              </span>
              {telegramReady ? (
                <>
                  <Button
                    size="sm"
                    disabled={pending.publish}
                    onClick={publish}
                  >
                    {pending.publish ? t("Publishing…") : t("Try again")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setScheduleOpen(true)}
                  >
                    {t("Reschedule")}
                  </Button>
                </>
              ) : null}
            </div>
          ) : null}

          {/* ---------- notes ---------- */}
          <section id="notes" className="scroll-mt-4">
            {step === 0 || notesOpen ? (
              <div className="rounded-2xl border bg-card p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <label
                    htmlFor="notes-field"
                    className="text-sm font-semibold"
                  >
                    {t("Your notes")}
                  </label>
                  {step > 0 ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setNotesOpen(false)}
                    >
                      {t("Collapse")}
                    </Button>
                  ) : null}
                </div>
                {item.angle ? (
                  // The AI's planned direction, kept apart from the founder's facts (content_items.angle).
                  <div className="mt-2 flex gap-2 rounded-xl bg-muted/60 px-3 py-2 text-xs leading-relaxed">
                    <AiMark className="mt-px size-4 shrink-0 rounded-[5px] [&_svg]:size-2.5" />
                    <p>
                      <span className="font-medium text-foreground">{t("Postbrain's idea:")} </span>
                      <span className="text-muted-foreground">{item.angle}</span>
                    </p>
                  </div>
                ) : null}
                <p className="mt-2 text-xs text-muted-foreground">
                  {item.angle
                    ? t("Add what really happened: a number, a name, a moment. Postbrain writes facts only from your notes.")
                    : t("What actually happened. Postbrain writes facts only from these notes.")}
                </p>
                <Textarea
                  id="notes-field"
                  value={notes}
                  readOnly={!editable}
                  placeholder={t("Date, time, place, speaker, one number, one quote…")}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    autosave.queue({ raw_input: e.target.value });
                  }}
                  onBlur={() => void flush()}
                  className="mt-2 min-h-28"
                />
                {!notes.trim() ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {item.angle
                      ? t("No notes yet: drafts follow Postbrain's idea and leave [slots] for the facts.")
                      : t("No notes: drafts will leave [slots] for missing facts.")}
                  </p>
                ) : null}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setNotesOpen(true)}
                className="flex w-full cursor-pointer items-center gap-2 rounded-2xl border bg-card px-4 py-2.5 text-left text-sm hover:border-foreground/40"
              >
                <span className="font-semibold">{t("Notes")}</span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">
                  {notes.trim()
                    ? `${t("{count} chars", { count: notes.length })} · ${notes.trim().split("\n")[0]}`
                    : t("No notes")}
                </span>
                <span className="text-xs font-medium">{t("Edit")}</span>
              </button>
            )}
          </section>

          {/* ---------- drafts ---------- */}
          {pending.draft || options.length > 0 ? (
            <section
              id="drafts"
              aria-label={t("Drafts")}
              className="flex scroll-mt-4 flex-col gap-3"
            >
              {step >= 2 && !pending.draft ? (
                <PickedStrip
                  picked={chosen}
                  open={compareOpen}
                  onToggle={() => setCompareOpen((o) => !o)}
                  actions={
                    editable ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={pending.draft}
                        onClick={requestDrafts}
                      >
                        {t("Write new drafts")}
                      </Button>
                    ) : null
                  }
                />
              ) : null}
              {pending.draft ? <DraftSkeletons /> : null}
              {showCompare ? (
                <DraftCards
                  options={options}
                  focused={focused}
                  onFocus={setFocused}
                  onUse={editable ? pick : () => undefined}
                  usePending={Boolean(pending.pick) || !editable}
                  channelName={channelName}
                />
              ) : null}
              {errors.pick ? (
                <p role="alert" className="text-sm text-destructive">
                  {errors.pick}
                </p>
              ) : null}
            </section>
          ) : null}

          {/* ---------- edit ---------- */}
          {step >= 2 ? (
            <section
              id="edit"
              aria-label={t("Final post")}
              className="flex scroll-mt-4 flex-col gap-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="shrink-0 text-sm font-semibold whitespace-nowrap">{t("Final post")}</h2>
                {textEditable ? (
                  <span
                    role="tablist"
                    aria-label={t("Post view")}
                    className="flex rounded-full border bg-card p-0.5 text-xs"
                  >
                    {(["write", "preview"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        role="tab"
                        aria-selected={view === v}
                        onClick={() => setView(v)}
                        className={cn(
                          "cursor-pointer rounded-full px-2.5 py-0.5 font-medium capitalize",
                          view === v
                            ? "bg-foreground text-background"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {t(v === "write" ? "Write" : "Preview")}
                      </button>
                    ))}
                  </span>
                ) : null}
                {platform === "telegram" && textEditable && !showPreview ? (
                  <FormatToolbar fieldId="body" onChange={changeBody} />
                ) : null}
                {editable && !showPreview ? (
                  <span className="order-last flex basis-full flex-wrap items-center gap-1 border-t pt-2">
                    <span className="mr-1 text-xs text-muted-foreground">{t("AI tools")}</span>
                    <RewriteMenu
                      projectId={projectId}
                      itemId={item.id}
                      body={body}
                      fieldId="body"
                      onApply={(next, { start, end }) => {
                        changeBody(next);
                        requestAnimationFrame(() => selectInField(field("body"), start, end - start));
                      }}
                    />
                    <HookLab projectId={projectId} itemId={item.id} body={body} onPick={(next) => changeBody(next)} />
                    <ScriptSwitch projectId={projectId} value={body} onConvert={(next) => changeBody(next)} />
                  </span>
                ) : null}
                <span className="ml-auto flex items-center gap-1">
                  {editable ? (
                    <SnippetPicker
                      projectId={projectId}
                      channelId={item.channel_id}
                      onInsert={(text) => {
                        // Insert at the cursor (or at the end), word for word, then save.
                        const el = document.getElementById(
                          "body",
                        ) as HTMLTextAreaElement | null;
                        const at =
                          el && document.activeElement === el
                            ? el.selectionStart
                            : body.length;
                        const before = body.slice(0, at);
                        const after = body.slice(at);
                        const sep =
                          before && !before.endsWith("\n") ? "\n\n" : "";
                        const next = `${before}${sep}${text}${after}`;
                        setBody(next);
                        autosave.queue({ body: next });
                      }}
                    />
                  ) : null}
                  {editable && edited ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={pending.learn}
                      onClick={learn}
                    >
                      <AiMark className="size-4" />
                      {pending.learn ? t("Learning…") : t("Learn from my edit")}
                    </Button>
                  ) : null}
                </span>
              </div>
              {showPreview && platform === "linkedin" ? (
                <LinkedinPreview name={channelName} body={body} />
              ) : showPreview && platform === "youtube" ? (
                <YoutubePreview
                  channelName={channelName}
                  body={body}
                  fields={youtubeFields}
                />
              ) : (
                <PostFrame
                  platform={platform}
                  channelName={channelName}
                  buttons={platform === "telegram" ? telegramFields.buttons : undefined}
                  pinned={platform === "telegram" && telegramFields.pin}
                  silent={platform === "telegram" && telegramFields.silent}
                  time={
                    item.scheduled_at
                      ? formatBrandTime(item.scheduled_at)
                      : item.published_at
                        ? formatBrandTime(item.published_at)
                        : undefined
                  }
                >
                  {!showPreview ? (
                    <Textarea
                      id="body"
                      aria-label={
                        platform === "youtube" ? t("Video description") : t("Post text")
                      }
                      value={body}
                      placeholder={t("Write the post here…")}
                      onChange={(e) => changeBody(e.target.value)}
                      onKeyDown={(e) => {
                        if (platform === "telegram") formatShortcut(e, changeBody);
                      }}
                      onBlur={() => void flush()}
                      className="min-h-40 resize-none rounded-md border-transparent bg-transparent p-0 text-[14.5px] leading-relaxed shadow-none focus-visible:border-transparent focus-visible:ring-0 md:text-[14.5px] dark:bg-transparent"
                    />
                  ) : platform === "telegram" ? (
                    <TelegramRichText body={body} />
                  ) : (
                    <p className="text-[14.5px] leading-relaxed break-words whitespace-pre-line">
                      {toPlain(body, { withLinks: true })}
                    </p>
                  )}
                </PostFrame>
              )}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <CharRing
                  used={visibleLength}
                  max={PLATFORMS[platform].maxChars}
                />
                {slots.length ? (
                  <button
                    type="button"
                    onClick={() => selectProblem("body", slots[0])}
                    className="cursor-pointer rounded-full border border-[#ffd3bf] bg-[#fff4ee] px-2 py-0.5 text-[#b23d0c] hover:border-[#b23d0c]"
                  >
                    {t(slots.length > 1 ? "{count} slots to fill" : "{count} slot to fill", { count: slots.length })}
                  </button>
                ) : null}
                {phrases.length ? (
                  <span className="rounded-full border border-[#e2d9fd] bg-[#f6f3ff] px-2 py-0.5 text-[#5b3fc4]">
                    {t(phrases.length > 1 ? "{count} AI-sounding phrases" : "{count} AI-sounding phrase", { count: phrases.length })}
                  </span>
                ) : null}
                {pending.learn ? (
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <AiMark className="size-4 motion-safe:animate-pulse" />{" "}
                    {t("Learning from your edit…")}
                  </span>
                ) : learnNote ? (
                  <span className="text-muted-foreground">{learnNote}</span>
                ) : null}
                {errors.learn ? (
                  <span className="text-destructive">{errors.learn}</span>
                ) : null}
              </div>
              <RuleSuggestions
                projectId={projectId}
                itemId={item.id}
                rules={proposedRules}
              />
              {platform === "telegram" && channel && status !== "archived" ? (
                <TelegramOptions
                  projectId={projectId}
                  itemId={item.id}
                  initial={telegramFields}
                  editable={textEditable && canEdit}
                  published={status === "published"}
                  onChange={setTelegramFields}
                />
              ) : null}
              {liveEdit ? (
                <p className="text-xs text-muted-foreground">
                  {liveChanged
                    ? t("You changed this post since it went out. Press Update in Telegram to send the changes.")
                    : t("Published. Edit the text or buttons here and update the post in Telegram.")}{" "}
                  {t("To delete it, delete it in Telegram: bots can only delete posts in the first 48 hours.")}
                </p>
              ) : null}
              {channel &&
              channel.platform !== "telegram" &&
              (status === "approved" || status === "scheduled") ? (
                <MarkPosted
                  projectId={projectId}
                  itemId={item.id}
                  platform={channel.platform}
                  body={body}
                  canEdit={canEdit}
                  flush={flush}
                />
              ) : null}
              {platform === "youtube" && channel ? (
                <YoutubeFields
                  projectId={projectId}
                  itemId={item.id}
                  initial={youtubeFields}
                  description={body}
                  editable={editable && canEdit}
                  onChange={setYoutubeFields}
                />
              ) : null}
              {!item.parent_id &&
              body.trim() &&
              canEdit &&
              status !== "archived" ? (
                <AdaptPanel
                  projectId={projectId}
                  itemId={item.id}
                  brandChannels={brandChannels}
                  versions={versions}
                  beforeRun={flush}
                />
              ) : null}
            </section>
          ) : null}

          {/* ---------- action bar ---------- */}
          <div className="sticky bottom-3 z-20 flex flex-col gap-2 rounded-2xl border bg-card/90 p-2.5 shadow-[0_8px_24px_rgba(17,17,17,0.08)] backdrop-blur">
            {scheduleOpen && status === "approved" && item.channel_id ? (
              <div className="flex flex-wrap items-center gap-2 px-1 text-sm text-muted-foreground">
                {t("Or use your posting times:")}
                <QueueButton projectId={projectId} itemId={item.id} channelId={item.channel_id} status={status} showNext onQueued={() => setScheduleOpen(false)} />
              </div>
            ) : null}
            {scheduleOpen &&
            (status === "approved" || status === "scheduled") ? (
              <SchedulePanel
                plannedFor={item.planned_for}
                initialIso={item.scheduled_at}
                pending={Boolean(pending.schedule)}
                onSchedule={schedule}
                onClose={() => setScheduleOpen(false)}
              />
            ) : null}
            {barError ? (
              <p
                role="alert"
                className="flex items-center gap-2 px-1 text-sm text-destructive"
              >
                {barError}
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() =>
                    ["draft", "move", "publish", "schedule", "cancel"].forEach(
                      clear,
                    )
                  }
                >
                  {t("Dismiss")}
                </Button>
              </p>
            ) : null}
            {confirm ? (
              <div className="flex flex-wrap items-center gap-2 px-1">
                <span className="min-w-0 flex-1 text-sm">
                  {confirm.kind === "pick"
                    ? t("Replace your edited text with {draft}?", { draft: t(OPTION_STYLES[confirm.option.label].label) })
                    : t("Replace the {count} drafts with new ones? Your post text stays.", { count: options.length })}
                </span>
                <Button variant="ghost" onClick={() => setConfirm(null)}>
                  {confirm.kind === "pick" ? t("Keep mine") : t("Cancel")}
                </Button>
                <Button
                  onClick={() =>
                    confirm.kind === "pick"
                      ? applyPick(confirm.option)
                      : writeDrafts()
                  }
                >
                  {confirm.kind === "pick" ? t("Replace") : t("Write new drafts")}
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <SaveIndicator
                  state={autosave.state}
                  savedAt={item.updated_at}
                  onRetry={() => void flush()}
                />
                {note ? (
                  <span className="min-w-0 flex-1 px-1 text-sm text-muted-foreground">
                    {note}
                  </span>
                ) : (
                  <span className="flex-1" />
                )}
                {secondary.map((action) => (
                  <ActionButton key={action.label} action={action} />
                ))}
                {primary ? <ActionButton action={primary} primary /> : null}
              </div>
            )}
          </div>
        </div>

        {showRail ? (
          <aside className="flex flex-col gap-4 xl:sticky xl:top-5">
            <section className="rounded-2xl border bg-card p-4">
              <h2 className="mb-1 text-sm font-semibold">{t("Checks")}</h2>
              <Checks
                title={title}
                body={body}
                platform={platform}
                platformFields={
                  platform === "youtube"
                    ? youtubeFields
                    : platform === "telegram"
                      ? telegramFields
                      : undefined
                }
                onSelect={selectProblem}
              />
            </section>
            {editable && body.trim() ? (
              <section className="rounded-2xl border bg-card p-4">
                <BrainCheck
                  projectId={projectId}
                  itemId={item.id}
                  body={body}
                  onApply={(next, _range, fix) => {
                    changeBody(next);
                    // So learning from the edit doesn't turn the brain's own fix into a new rule.
                    void recordAppliedFix(projectId, item.id, fix);
                  }}
                  onLocate={(index, length) => selectInField(field("body"), index, length)}
                />
              </section>
            ) : null}
            <section className="rounded-2xl border bg-card p-4">
              <h2 className="mb-2 text-sm font-semibold">{t("Production")}</h2>
              <Production projectId={projectId} item={item} />
              <h2 className="mt-4 mb-1 text-sm font-semibold">{t("Details")}</h2>
              <Details
                item={item}
                channel={channel}
                postUrl={url ?? item.published_url}
              />
            </section>
            {status === "in_review" || status === "approved" ? (
              <section className="flex flex-col gap-2 rounded-2xl border bg-card p-4">
                <h2 className="text-sm font-semibold">{t("Get a client's OK")}</h2>
                <p className="text-xs text-muted-foreground">{t("Share a link: they can approve or ask for changes without an account.")}</p>
                <ShareForReviewButton projectId={projectId} itemId={item.id} canShare={canEdit} />
              </section>
            ) : null}
            <section className="rounded-2xl border bg-card p-4">
              <CommentsPanel projectId={projectId} itemId={item.id} />
            </section>
            <section className="rounded-2xl border bg-card p-4">
              <ActivityList projectId={projectId} itemId={item.id} refreshKey={item.status} />
            </section>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
