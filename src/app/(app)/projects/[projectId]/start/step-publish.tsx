"use client";

import { CalendarClockIcon, CheckIcon, SendIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { DateTimePicker } from "@/components/app/controls/date-time-picker";
import { SelectField } from "@/components/app/controls/select-field";
import { TelegramMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { moveStatus } from "../items/[itemId]/actions";
import { TelegramWizard, type WizardTarget } from "../channels/telegram-wizard";
import { publishFirstPost } from "./actions";
import { planFirstMonthLater } from "./month-actions";
import { monthPlanningKey } from "./step-month";
import { ErrorLine, StepFrame, useStartNav } from "./step-frame";
import { LearnedFromEdit, PostPreview } from "./step-post";
import type { SetupState } from "./steps";

export function StepPublish({ state }: { state: SetupState }) {
  const { projectId, post } = state;
  const { go, refresh } = useStartNav(projectId);
  const t = useT();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (!post || post.status === "drafting" || post.status === "idea") {
    return (
      <StepFrame
        step="publish"
        title={t("Approve & publish")}
        description={post ? t("“{title}” is still being edited.", { title: post.title ?? "" }) : t("Write your first post, then approve it here.")}
        actions={
          <Button type="button" onClick={() => go("post", post?.id)}>
            {post ? t("Back to the post") : t("Write your first post")}
          </Button>
        }
        onSkip={state.counts.approved > 0 ? () => go("month") : undefined}
      >
        {null}
      </StepFrame>
    );
  }

  if (post.status === "in_review") {
    const move = (to: "approved" | "drafting") =>
      startTransition(async () => {
        setError(undefined);
        const result = await moveStatus(projectId, post.id, "in_review", to);
        if (result.error) return setError(result.error);
        if (to === "drafting") return go("post", post.id);
        // Approved: plan the first month in the background now, so the last step has nothing to wait for.
        const planning = await planFirstMonthLater(projectId);
        if (!planning.error) window.sessionStorage.setItem(monthPlanningKey(projectId), String(Date.now()));
        refresh();
      });
    return (
      <StepFrame
        step="publish"
        title={t("Read it once more, then approve")}
        description={t("Approving locks in this version. Only approved posts can go out.")}
        actions={
          <>
            <Button type="button" onClick={() => move("approved")} disabled={pending}>
              <CheckIcon />
              {pending ? t("Approving…") : t("Approve")}
            </Button>
            <Button type="button" variant="outline" onClick={() => move("drafting")} disabled={pending}>
              {t("Back to editing")}
            </Button>
          </>
        }
      >
        <PostPreview body={post.body} />
        <LearnedFromEdit projectId={projectId} post={post} />
        <ErrorLine message={error} />
      </StepFrame>
    );
  }

  if (post.status === "scheduled" || post.status === "published") {
    return (
      <StepFrame
        step="publish"
        title={post.status === "published" ? t("Your first post is live") : t("Your first post is scheduled")}
        description={`“${post.title}”`}
        actions={<Button type="button" onClick={() => go("month")}>{t("Next: plan the month")}</Button>}
      >
        <PostPreview body={post.body} />
        <LearnedFromEdit projectId={projectId} post={post} />
      </StepFrame>
    );
  }

  return <PublishPanel state={state} post={post} />;
}

function PublishPanel({ state, post }: { state: SetupState; post: NonNullable<SetupState["post"]> }) {
  const { projectId, channels } = state;
  const { go, refresh } = useStartNav(projectId);
  const t = useT();
  const connected = channels.filter((c) => c.platform === "telegram" && c.external_id);
  const [picked, setChannelId] = useState("");
  // The post's own channel if it's connected, else the first connected one (also right after connecting in the wizard).
  const channelId = connected.some((c) => c.id === picked) ? picked : ((connected.find((c) => c.id === post.channel_id) ?? connected[0])?.id ?? "");
  const [scheduling, setScheduling] = useState(false);
  const [when, setWhen] = useState<string | null>(null);
  const [wizard, setWizard] = useState<WizardTarget | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const unconnected = channels.find((c) => c.platform === "telegram" && !c.external_id);
  const target = channelId ? connected.find((c) => c.id === channelId) : undefined;

  function publish(at: string | null) {
    if (!channelId) return;
    setError(undefined);
    startTransition(async () => {
      const result = await publishFirstPost(projectId, { itemId: post.id, channelId, when: at });
      if (result.error) return setError(result.error);
      if (at) toast.success(t("Scheduled for {channel}", { channel: target?.name ?? "Telegram" }));
      else
        toast.success(t("Published to {channel}", { channel: target?.name ?? "Telegram" }), {
          action: result.url ? { label: t("View"), onClick: () => window.open(result.url, "_blank", "noopener,noreferrer") } : undefined,
        });
      go("month");
    });
  }

  return (
    <StepFrame
      step="publish"
      title={t("Approved. Ship it?")}
      description={
        connected.length > 0
          ? t("Publish to Telegram now, or pick a time and Postbrain sends it for you.")
          : t("Connect your Telegram channel and Postbrain can publish this for you. Or finish now and publish later.")
      }
      onSkip={() => go("month")}
      actions={
        connected.length > 0 ? (
          scheduling ? (
            <>
              <Button type="button" onClick={() => when && publish(when)} disabled={!when || pending}>
                <CalendarClockIcon />
                {pending ? t("Scheduling…") : t("Schedule")}
              </Button>
              <Button type="button" variant="outline" onClick={() => setScheduling(false)} disabled={pending}>
                {t("Cancel")}
              </Button>
            </>
          ) : (
            <>
              <Button type="button" onClick={() => publish(null)} disabled={!channelId || pending}>
                <SendIcon />
                {pending ? t("Publishing…") : t("Publish now")}
              </Button>
              <Button type="button" variant="outline" onClick={() => setScheduling(true)} disabled={pending}>
                <CalendarClockIcon /> {t("Schedule")}
              </Button>
            </>
          )
        ) : state.telegram ? (
          <Button
            type="button"
            onClick={() =>
              setWizard(unconnected ? { kind: "connect", channelId: unconnected.id, handle: unconnected.handle, name: unconnected.name } : { kind: "create" })
            }
          >
            <TelegramMark className="size-5" /> {t("Connect Telegram to publish")}
          </Button>
        ) : undefined
      }
    >
      <PostPreview body={post.body} />
      <LearnedFromEdit projectId={projectId} post={post} />

      {connected.length > 1 ? (
        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <span className="text-sm font-medium" id="start-publish-channel">
            {t("Publish to")}
          </span>
          <SelectField
            aria-label={t("Publish to")}
            value={channelId}
            onValueChange={setChannelId}
            options={connected.map((c) => ({ value: c.id, label: c.handle ? `${c.name} · ${c.handle}` : c.name }))}
            disabled={pending}
          />
        </div>
      ) : target ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <TelegramMark className="size-5" /> {t("Goes to")} <span className="font-medium text-foreground">{target.name}</span>
          {target.handle ? <span>{target.handle}</span> : null}
        </p>
      ) : null}

      {scheduling ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">{t("When")}</span>
          <div className="max-w-full overflow-x-auto">
            <DateTimePicker onChange={setWhen} />
          </div>
        </div>
      ) : null}

      {!state.telegram && connected.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("Connecting Telegram is unavailable right now. Your post is approved and waits on the Calendar.")}</p>
      ) : null}

      <ErrorLine message={error} />
      {error && (error.startsWith("Fill these first") || error.startsWith(t("Fill these first: {slots}").split("{slots}")[0])) ? (
        <Link href={`/projects/${projectId}/items/${post.id}`} className="text-sm font-medium underline-offset-4 hover:underline">
          {t("Open the post to fill them in")}
        </Link>
      ) : null}

      {state.telegram ? (
        <TelegramWizard
          projectId={projectId}
          target={wizard}
          botUsername={state.telegram.botUsername}
          botAdminUrl={state.telegram.botAdminUrl}
          codes={state.telegram.codes}
          defaultLanguage={state.brand.language}
          onClose={() => {
            setWizard(null);
            refresh();
          }}
        />
      ) : null}
    </StepFrame>
  );
}
