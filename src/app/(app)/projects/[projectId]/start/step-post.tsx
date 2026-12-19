"use client";

import { ArrowRightIcon, PencilLineIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { AiMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { findSlots } from "@/lib/ai/style";
import { PLATFORMS, RUBRIC_COLOR_STYLES, RULE_KIND_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { chooseOption, draftOptions, moveStatus, updateItem } from "../items/[itemId]/actions";
import { OPTION_STYLES } from "../items/[itemId]/editor-utils";
import { RuleSuggestions } from "../items/[itemId]/rule-suggestions";
import { learnFromFirstEditLater, startFirstPost, suggestFirstIdeas, type StartIdea } from "./actions";
import { ChoiceCard, ErrorLine, StepFrame, Thinking, useStartNav } from "./step-frame";
import type { SetupState, StepId } from "./steps";

type Post = NonNullable<SetupState["post"]>;


export function StepPost({ state, done }: { state: SetupState; done: Record<StepId, boolean> }) {
  const [fresh, setFresh] = useState(false);
  const { go } = useStartNav(state.projectId);
  const t = useT();
  const post = state.post;

  if (!state.brand.onboarded) {
    return (
      <StepFrame step="post" title={t("Your first post")} description={t("Drafts are written from the brand brain, so build that first.")}>
        <Button type="button" className="self-start" onClick={() => go("brand")}>
          {t("Go to About your brand")}
        </Button>
      </StepFrame>
    );
  }

  if (post && !fresh) {
    if (post.status === "in_review" || post.status === "approved") {
      return (
        <StepFrame
          step="post"
          title={t("Your first post is written")}
          description={t(post.status === "approved" ? "“{title}” is approved." : "“{title}” is waiting for your approval.", { title: post.title ?? "" })}
          actions={
            <>
              <Button type="button" onClick={() => go("publish", post.id)}>
                {t("Continue to approve")}
                <ArrowRightIcon />
              </Button>
              <Button type="button" variant="outline" onClick={() => setFresh(true)}>
                {t("Start another post")}
              </Button>
            </>
          }
        >
          <PostPreview body={post.body} />
        </StepFrame>
      );
    }
    if (post.options.length === 0) return <RetryDrafts state={state} post={post} onFresh={() => setFresh(true)} />;
    if (!post.options.some((o) => o.chosen)) return <PickDraft state={state} post={post} onFresh={() => setFresh(true)} />;
    return <EditDraft key={post.id} state={state} post={post} />;
  }

  return <IdeaPicker state={state} hasPosts={done.post} />;
}

// ---------- idea → notes → three drafts ----------

const OWN = -1;

/** A brand with no posts yet opens its channel by introducing itself, before any series post. No AI call needed. */
function introIdea(state: SetupState): StartIdea {
  return {
    title: `Introducing ${state.projectName}`,
    angle: "The first post on a new channel: what the brand does and for whom, why it started, and what people can expect to see here.",
    rubricId: null,
  };
}

function IdeaPicker({ state, hasPosts }: { state: SetupState; hasPosts: boolean }) {
  const { projectId, channels, rubrics } = state;
  const { go } = useStartNav(projectId);
  const t = useT();
  const fresh = state.brand.startingFresh;
  const [ideas, setIdeas] = useState<StartIdea[] | null>(() => (fresh ? [introIdea(state)] : null));
  const [picked, setPicked] = useState<number | null>(fresh ? 0 : null);
  const [ownTitle, setOwnTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [channelId, setChannelId] = useState(() => (channels.find((c) => c.platform === "telegram") ?? channels[0])?.id ?? "");
  const [error, setError] = useState<string>();
  const [loading, startLoading] = useTransition();
  const [writing, startWriting] = useTransition();

  function load() {
    setError(undefined);
    startLoading(async () => {
      const result = await suggestFirstIdeas(projectId);
      if (result.error || !result.ideas) return setError(result.error ?? t("No ideas came back. Try again."));
      // The intro stays first for a new brand; the AI ideas join it.
      setIdeas(fresh ? [introIdea(state), ...result.ideas] : result.ideas);
    });
  }

  const idea = picked !== null && picked !== OWN ? ideas?.[picked] : null;
  const title = picked === OWN ? ownTitle.trim() : (idea?.title ?? "");

  function pickIdea(i: number) {
    setPicked(i);
    const rubricChannel = ideas?.[i]?.rubricId ? rubrics.find((r) => r.id === ideas[i].rubricId)?.channel_id : null;
    if (rubricChannel) setChannelId(rubricChannel);
  }

  function write() {
    setError(undefined);
    startWriting(async () => {
      const result = await startFirstPost(projectId, {
        title,
        angle: idea?.angle ?? "",
        notes,
        rubricId: idea?.rubricId ?? null,
        channelId: channelId || null,
        fromAi: picked !== OWN,
      });
      if (result.error && !result.itemId) return setError(result.error);
      if (result.error) toast.error(result.error);
      go("post", result.itemId);
    });
  }

  return (
    <StepFrame
      step="post"
      title={t("Your first post")}
      description={
        fresh
          ? t("A new channel starts by saying who you are. Add a line of real detail, and Postbrain writes three drafts in your voice.")
          : t("Pick an idea for this week, add a line of real detail, and Postbrain writes three drafts in your voice.")
      }
      actions={
        picked !== null ? (
          <>
            <Button type="button" onClick={write} disabled={!title || writing}>
              <SparklesIcon />
              {writing ? t("Writing three drafts…") : t("Write 3 drafts")}
            </Button>
            {writing ? (
              <Thinking text={t("Typical, bold and rare. Usually 20–40 seconds.")} />
            ) : fresh && ideas?.length === 1 ? (
              <Button type="button" variant="outline" onClick={load} disabled={loading}>
                {loading ? t("Thinking…") : t("Other ideas")}
              </Button>
            ) : null}
          </>
        ) : !ideas ? (
          <>
            <Button type="button" onClick={load} disabled={loading}>
              {loading ? t("Thinking…") : t("Suggest ideas for this week")}
            </Button>
            <Button type="button" variant="outline" onClick={() => setPicked(OWN)} disabled={loading}>
              <PencilLineIcon /> {t("I have my own idea")}
            </Button>
          </>
        ) : undefined
      }
    >
      {hasPosts ? (
        <p className="text-sm text-muted-foreground">
          {t("You already have a post past drafting.")}{" "}
          <button type="button" className="cursor-pointer font-medium text-foreground underline-offset-4 hover:underline" onClick={() => go("publish")}>
            {t("Go to approve")}
          </button>
        </p>
      ) : null}
      {loading ? <Thinking text={t("Looking at your brain and pillars…")} /> : null}
      <ErrorLine message={error} />

      {ideas && !loading ? (
        <div role="radiogroup" aria-label={t("Ideas for this week")} className="grid gap-3 md:grid-cols-2">
          {ideas.map((it, i) => {
            const rubric = it.rubricId ? rubrics.find((r) => r.id === it.rubricId) : null;
            return (
              <ChoiceCard key={`${it.title}-${i}`} selected={picked === i} onSelect={() => pickIdea(i)} disabled={writing}>
                {rubric ? (
                  <span className={cn("self-start rounded-full px-2 py-0.5 text-[11px] font-semibold", RUBRIC_COLOR_STYLES[rubric.color].className)}>{rubric.name}</span>
                ) : null}
                <span className="text-sm font-semibold break-words">{it.title}</span>
                <span className="text-xs text-muted-foreground">{it.angle}</span>
              </ChoiceCard>
            );
          })}
          <ChoiceCard selected={picked === OWN} onSelect={() => setPicked(OWN)} disabled={writing}>
            <span className="flex items-center gap-2 text-sm font-semibold">
              <PencilLineIcon className="size-4" /> {t("My own idea")}
            </span>
            <span className="text-xs text-muted-foreground">{t("Something that happened this week, or a post you've been meaning to write.")}</span>
          </ChoiceCard>
        </div>
      ) : null}

      {picked !== null ? (
        <div className="flex flex-col gap-4 rounded-xl border bg-panel p-4">
          {picked === OWN ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="start-own-title">{t("Your idea")}</Label>
              <Input id="start-own-title" value={ownTitle} onChange={(e) => setOwnTitle(e.target.value)} maxLength={200} placeholder={t("e.g. What we learned from our first meetup")} disabled={writing} />
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="start-notes">
              {t("A line or two of real detail")} <span className="font-normal text-muted-foreground">{t("(optional, but drafts get much better)")}</span>
            </Label>
            <Textarea
              id="start-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              placeholder={
                fresh && picked === 0
                  ? t("Why you started, and one real detail: a moment, a number, a first customer. Postbrain never invents facts; it leaves [slots] instead.")
                  : t("What happened, a number, a name, a quote. Postbrain never invents facts; it leaves [slots] instead.")
              }
              className="min-h-20 bg-card"
              disabled={writing}
            />
          </div>
          {channels.length > 0 ? (
            <div className="flex flex-col gap-1.5 sm:max-w-xs">
              <Label htmlFor="start-post-channel">{t("Channel")}</Label>
              <SelectField
                id="start-post-channel"
                value={channelId}
                onValueChange={setChannelId}
                options={channels.map((c) => ({ value: c.id, label: `${c.name} · ${PLATFORMS[c.platform].label}` }))}
                disabled={writing}
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </StepFrame>
  );
}

function RetryDrafts({ state, post, onFresh }: { state: SetupState; post: Post; onFresh: () => void }) {
  const { refresh } = useStartNav(state.projectId);
  const t = useT();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <StepFrame
      step="post"
      title={post.title}
      description={t("The post is saved. Postbrain hasn't written its drafts yet.")}
      actions={
        <>
          <Button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                setError(undefined);
                const result = await draftOptions(state.projectId, post.id, post.raw_input ?? "");
                if (result.error) return setError(result.error);
                refresh();
              })
            }
          >
            <SparklesIcon />
            {pending ? t("Writing three drafts…") : t("Write 3 drafts")}
          </Button>
          <Button type="button" variant="outline" onClick={onFresh} disabled={pending}>
            {t("Pick another idea")}
          </Button>
        </>
      }
    >
      {pending ? <Thinking text={t("Safe, bold and unexpected. Usually 20–40 seconds.")} /> : null}
      <ErrorLine message={error} />
    </StepFrame>
  );
}

// ---------- pick one of three ----------

function PickDraft({ state, post, onFresh }: { state: SetupState; post: Post; onFresh: () => void }) {
  const { refresh } = useStartNav(state.projectId);
  const t = useT();
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function use() {
    if (!picked) return;
    setError(undefined);
    startTransition(async () => {
      const result = await chooseOption(state.projectId, post.id, picked);
      if (result.error) return setError(result.error);
      refresh();
    });
  }

  return (
    <StepFrame
      step="post"
      title={t("Pick the draft closest to you")}
      description={t("For “{title}”. You'll edit it next, so pick the best starting point, not a perfect post.", { title: post.title ?? "" })}
      actions={
        <>
          <Button type="button" onClick={use} disabled={!picked || pending}>
            {pending ? t("Opening…") : t("Edit this one")}
            <ArrowRightIcon />
          </Button>
          <Button type="button" variant="outline" onClick={onFresh} disabled={pending}>
            {t("Different idea")}
          </Button>
        </>
      }
    >
      <div role="radiogroup" aria-label={t("Drafts")} className="grid gap-3 lg:grid-cols-3">
        {post.options.map((o) => (
          <ChoiceCard key={o.id} selected={picked === o.id} onSelect={() => setPicked(o.id)} disabled={pending}>
            <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t(OPTION_STYLES[o.label].label)}</span>
            <span className="max-h-72 overflow-y-auto text-sm leading-relaxed break-words whitespace-pre-line">{o.body}</span>
          </ChoiceCard>
        ))}
      </div>
      <ErrorLine message={error} />
    </StepFrame>
  );
}

// ---------- edit → learn → send for approval ----------

function learningKey(itemId: string) {
  return `postbrain:start:learning:${itemId}`;
}

/** How long the screens keep refreshing for rules after the edit was sent (learning usually takes ~25 s). */
const LEARN_WAIT_MS = 90_000;

function EditDraft({ state, post }: { state: SetupState; post: Post }) {
  const { projectId } = state;
  const { go } = useStartNav(projectId);
  const t = useT();
  const [body, setBody] = useState(post.body ?? "");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const chosen = post.options.find((o) => o.chosen);

  // One step: save, start learning from the edit in the background, move on to approve. The rules show up there.
  function sendForApproval() {
    setError(undefined);
    startTransition(async () => {
      if (body !== (post.body ?? "")) {
        const saved = await updateItem(projectId, post.id, { body });
        if (saved.error) return setError(saved.error);
      }
      // Approving needs every [slot] filled (same check as approve and publish), so say it here, where it can be fixed.
      const slots = findSlots(body);
      if (slots.length > 0) return setError(t("Fill these first: {slots}", { slots: slots.map((slot) => slot.text).join(" ") }));
      if (chosen && body.trim() !== chosen.body.trim()) {
        const learning = await learnFromFirstEditLater(projectId, post.id);
        if (!learning.error) window.sessionStorage.setItem(learningKey(post.id), String(Date.now()));
      }
      if (post.status !== "in_review") {
        const moved = await moveStatus(projectId, post.id, post.status, "in_review");
        if (moved.error) return setError(moved.error);
      }
      go("publish", post.id);
    });
  }

  return (
    <StepFrame
      step="post"
      title={t("Make it yours")}
      description={t("Change what you'd say differently: a word, an opener, a line. Postbrain compares your version with its draft and turns what you changed into rules.")}
      actions={
        <>
          <Button type="button" onClick={sendForApproval} disabled={pending || !body.trim()}>
            {pending ? t("Saving…") : t("Done, send for approval")}
            <ArrowRightIcon />
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href={`/projects/${projectId}/items/${post.id}`} />}>
            {t("Open full editor")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="start-body">{post.title}</Label>
        <Textarea
          id="start-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={20_000}
          className="min-h-56 text-[15px] leading-relaxed"
          disabled={pending}
        />
        <p className="text-xs text-muted-foreground tabular-nums">{t("{count} characters · [square brackets] are facts for you to fill in", { count: body.length })}</p>
      </div>
      <ErrorLine message={error} />
    </StepFrame>
  );
}

/**
 * What Postbrain learned from the first edit. Learning runs in the background after "send for approval", so this
 * refreshes the page every few seconds until the proposed rules arrive (or ~90 s pass).
 */
export function LearnedFromEdit({ projectId, post }: { projectId: string; post: Post }) {
  const { refresh } = useStartNav(projectId);
  const t = useT();
  const [waiting, setWaiting] = useState(false);
  const [nothingLearned, setNothingLearned] = useState(false);
  const proposed = post.rules.filter((r) => r.status === "proposed");
  const answered = post.rules.filter((r) => r.status !== "proposed");
  const hasRules = post.rules.length > 0;

  useEffect(() => {
    const started = Number(window.sessionStorage.getItem(learningKey(post.id)) ?? 0);
    const left = started + LEARN_WAIT_MS - Date.now();
    // Learning finished after this edit was sent (post.learned_at), with or without rules.
    const finished = started > 0 && post.learned_at !== null && Date.parse(post.learned_at) >= started - 2000;
    if (hasRules || finished || left <= 0) {
      window.sessionStorage.removeItem(learningKey(post.id));
      // Reading browser storage is a sync with an external system, so it belongs in an effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWaiting(false);
      setNothingLearned(finished && !hasRules);
      return;
    }
    setWaiting(true);
    const tick = window.setInterval(refresh, 4000);
    const stop = window.setTimeout(() => {
      window.clearInterval(tick);
      window.sessionStorage.removeItem(learningKey(post.id));
      setWaiting(false);
    }, left);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(stop);
    };
  }, [hasRules, post.id, post.learned_at, refresh]);

  if (nothingLearned)
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
        <AiMark className="size-5" />
        {t("Nothing new to learn from this edit: it already fits your brand's voice.")}
      </p>
    );
  if (!hasRules && !waiting) return null;

  return (
    <section aria-label={t("What Postbrain learned")} className="flex flex-col gap-3 rounded-2xl bg-brand-soft/40 p-4">
      <h3 className="flex items-center gap-2 font-heading text-base font-semibold">
        <AiMark className="size-6" />
        {hasRules ? t("Postbrain learned from your edit") : t("Postbrain is learning from your edit")}
      </h3>
      {!hasRules ? <Thinking text={t("Comparing your version with its draft. You can approve meanwhile.")} /> : null}
      {proposed.length > 0 ? (
        <>
          <p className="text-sm text-muted-foreground">{t("Keep the ones that sound like you. Every future draft follows them.")}</p>
          <RuleSuggestions projectId={projectId} itemId={post.id} rules={proposed} />
        </>
      ) : null}
      {answered.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {answered.map((r) => (
            <li key={r.id} className="flex items-start gap-2 text-sm">
              <span className={cn("mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", RULE_KIND_STYLES[r.kind].className)}>
                {t(RULE_KIND_STYLES[r.kind].label)}
              </span>
              <span className={cn("min-w-0 break-words", r.status === "dismissed" && "text-muted-foreground line-through")}>
                {r.status === "dismissed" ? <span className="sr-only">{t("Dismissed:")} </span> : null}
                {r.text}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function PostPreview({ body }: { body: string | null }) {
  const t = useT();
  return (
    <div className="max-h-80 overflow-y-auto rounded-xl border bg-panel p-4 text-[15px] leading-relaxed break-words whitespace-pre-line">
      {body?.trim() || <span className="text-muted-foreground">{t("This post has no text yet.")}</span>}
    </div>
  );
}
