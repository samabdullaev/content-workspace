"use client";

import { ArrowRightIcon, PencilLineIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PLATFORMS, RUBRIC_COLOR_STYLES, RULE_KIND_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { chooseOption, draftOptions, learnFromEdit, moveStatus, updateItem } from "../items/[itemId]/actions";
import { RuleSuggestions } from "../items/[itemId]/rule-suggestions";
import { startFirstPost, suggestFirstIdeas, type StartIdea } from "./actions";
import { ChoiceCard, ErrorLine, StepFrame, Thinking, useStartNav } from "./step-frame";
import type { SetupState, StepId } from "./steps";

type Post = NonNullable<SetupState["post"]>;

const OPTION_LABELS = { typical: "Safe", bold: "Bold", rare: "Unexpected", agent: "Your AI" } as const;

export function StepPost({ state, done }: { state: SetupState; done: Record<StepId, boolean> }) {
  const [fresh, setFresh] = useState(false);
  const { go } = useStartNav(state.projectId);
  const post = state.post;

  if (!state.brand.onboarded) {
    return (
      <StepFrame step="post" title="Your first post" description="Drafts are written from the brand brain, so build that first.">
        <Button type="button" className="self-start" onClick={() => go("brand")}>
          Go to About your brand
        </Button>
      </StepFrame>
    );
  }

  if (post && !fresh) {
    if (post.status === "in_review" || post.status === "approved") {
      return (
        <StepFrame
          step="post"
          title="Your first post is written"
          description={`“${post.title}” is ${post.status === "approved" ? "approved" : "waiting for your approval"}.`}
          actions={
            <>
              <Button type="button" onClick={() => go("publish", post.id)}>
                Continue to approve
                <ArrowRightIcon />
              </Button>
              <Button type="button" variant="outline" onClick={() => setFresh(true)}>
                Start another post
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

function IdeaPicker({ state, hasPosts }: { state: SetupState; hasPosts: boolean }) {
  const { projectId, channels, rubrics } = state;
  const { go } = useStartNav(projectId);
  const [ideas, setIdeas] = useState<StartIdea[] | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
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
      if (result.error || !result.ideas) return setError(result.error ?? "No ideas came back. Try again.");
      setIdeas(result.ideas);
      setPicked(null);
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
      title="Your first post"
      description="Pick an idea for this week, add a line of real detail, and Postbrain writes three drafts in your voice."
      actions={
        picked !== null ? (
          <>
            <Button type="button" onClick={write} disabled={!title || writing}>
              <SparklesIcon />
              {writing ? "Writing three drafts…" : "Write 3 drafts"}
            </Button>
            {writing ? <Thinking text="Safe, bold and unexpected. Usually 20–40 seconds." /> : null}
          </>
        ) : !ideas ? (
          <>
            <Button type="button" onClick={load} disabled={loading}>
              {loading ? "Thinking…" : "Suggest ideas for this week"}
            </Button>
            <Button type="button" variant="outline" onClick={() => setPicked(OWN)} disabled={loading}>
              <PencilLineIcon /> I have my own idea
            </Button>
          </>
        ) : undefined
      }
    >
      {hasPosts ? (
        <p className="text-sm text-muted-foreground">
          You already have a post past drafting.{" "}
          <button type="button" className="cursor-pointer font-medium text-foreground underline-offset-4 hover:underline" onClick={() => go("publish")}>
            Go to approve
          </button>
        </p>
      ) : null}
      {loading ? <Thinking text="Looking at your brain and pillars…" /> : null}
      <ErrorLine message={error} />

      {ideas && !loading ? (
        <div role="radiogroup" aria-label="Ideas for this week" className="grid gap-3 md:grid-cols-2">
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
              <PencilLineIcon className="size-4" /> My own idea
            </span>
            <span className="text-xs text-muted-foreground">Something that happened this week, or a post you&apos;ve been meaning to write.</span>
          </ChoiceCard>
        </div>
      ) : null}

      {picked !== null ? (
        <div className="flex flex-col gap-4 rounded-xl border bg-panel p-4">
          {picked === OWN ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="start-own-title">Your idea</Label>
              <Input id="start-own-title" value={ownTitle} onChange={(e) => setOwnTitle(e.target.value)} maxLength={200} placeholder="e.g. What we learned from our first meetup" disabled={writing} />
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="start-notes">
              A line or two of real detail <span className="font-normal text-muted-foreground">(optional, but drafts get much better)</span>
            </Label>
            <Textarea
              id="start-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              placeholder="What happened, a number, a name, a quote. Postbrain never invents facts; it leaves [slots] instead."
              className="min-h-20 bg-card"
              disabled={writing}
            />
          </div>
          {channels.length > 0 ? (
            <div className="flex flex-col gap-1.5 sm:max-w-xs">
              <Label htmlFor="start-post-channel">Channel</Label>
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
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <StepFrame
      step="post"
      title={post.title}
      description="The post is saved. Postbrain hasn't written its drafts yet."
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
            {pending ? "Writing three drafts…" : "Write 3 drafts"}
          </Button>
          <Button type="button" variant="outline" onClick={onFresh} disabled={pending}>
            Pick another idea
          </Button>
        </>
      }
    >
      {pending ? <Thinking text="Safe, bold and unexpected. Usually 20–40 seconds." /> : null}
      <ErrorLine message={error} />
    </StepFrame>
  );
}

// ---------- pick one of three ----------

function PickDraft({ state, post, onFresh }: { state: SetupState; post: Post; onFresh: () => void }) {
  const { refresh } = useStartNav(state.projectId);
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
      title="Pick the draft closest to you"
      description={`For “${post.title}”. You'll edit it next, so pick the best starting point, not a perfect post.`}
      actions={
        <>
          <Button type="button" onClick={use} disabled={!picked || pending}>
            {pending ? "Opening…" : "Edit this one"}
            <ArrowRightIcon />
          </Button>
          <Button type="button" variant="outline" onClick={onFresh} disabled={pending}>
            Different idea
          </Button>
        </>
      }
    >
      <div role="radiogroup" aria-label="Drafts" className="grid gap-3 lg:grid-cols-3">
        {post.options.map((o) => (
          <ChoiceCard key={o.id} selected={picked === o.id} onSelect={() => setPicked(o.id)} disabled={pending}>
            <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{OPTION_LABELS[o.label]}</span>
            <span className="max-h-72 overflow-y-auto text-sm leading-relaxed break-words whitespace-pre-line">{o.body}</span>
          </ChoiceCard>
        ))}
      </div>
      <ErrorLine message={error} />
    </StepFrame>
  );
}

// ---------- edit → learn → send for approval ----------

type Learned = { proposed: number; note?: string };

function EditDraft({ state, post }: { state: SetupState; post: Post }) {
  const { projectId } = state;
  const { go, refresh } = useStartNav(projectId);
  const [body, setBody] = useState(post.body ?? "");
  const [learned, setLearned] = useState<Learned | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [stage, setStage] = useState<"saving" | "learning" | "sending" | null>(null);

  const proposed = post.rules.filter((r) => r.status === "proposed");
  const answered = post.rules.filter((r) => r.status !== "proposed");
  const hasLearned = learned !== null || post.rules.length > 0;

  async function save() {
    if (body === (post.body ?? "")) return true;
    const result = await updateItem(projectId, post.id, { body });
    if (result.error) {
      setError(result.error);
      return false;
    }
    return true;
  }

  function doneEditing() {
    setError(undefined);
    startTransition(async () => {
      setStage("saving");
      if (!(await save())) return setStage(null);
      setStage("learning");
      const result = await learnFromEdit(projectId, post.id);
      setStage(null);
      if (result.error) {
        setLearned({ proposed: 0, note: `Couldn't learn from this edit: ${result.error}` });
        return;
      }
      setLearned({
        proposed: result.proposed ?? 0,
        note:
          result.skipped === "No edits to learn from yet."
            ? "You kept the draft as it was, so there's nothing new to learn. Change a line the way you'd say it, and Postbrain picks up the pattern."
            : result.skipped ?? (result.proposed ? undefined : "Your edit matched what Postbrain already knows. Nice."),
      });
      refresh();
    });
  }

  function sendForApproval() {
    setError(undefined);
    startTransition(async () => {
      setStage("sending");
      if (!(await save())) return setStage(null);
      if (post.status !== "in_review") {
        const result = await moveStatus(projectId, post.id, post.status, "in_review");
        if (result.error) {
          setStage(null);
          return setError(result.error);
        }
      }
      go("publish", post.id);
    });
  }

  return (
    <StepFrame
      step="post"
      title="Make it yours"
      description="Change what you'd say differently: a word, an opener, a line. Postbrain watches what you change and turns it into a rule."
      actions={
        hasLearned ? (
          <>
            <Button type="button" onClick={sendForApproval} disabled={pending || !body.trim()}>
              {stage === "sending" ? "Sending…" : "Send for approval"}
              <ArrowRightIcon />
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href={`/projects/${projectId}/items/${post.id}`} />}>
              Open full editor
            </Button>
          </>
        ) : (
          <>
            <Button type="button" onClick={doneEditing} disabled={pending || !body.trim()}>
              {stage === "learning" ? "Learning from your edit…" : stage === "saving" ? "Saving…" : "Done editing"}
              <ArrowRightIcon />
            </Button>
            {stage === "learning" ? <Thinking text="Comparing your version with the draft…" /> : null}
          </>
        )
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
        <p className="text-xs text-muted-foreground tabular-nums">{body.length} characters · [square brackets] are facts for you to fill in</p>
      </div>
      <ErrorLine message={error} />

      {hasLearned ? (
        <section aria-label="What Postbrain learned" className="flex flex-col gap-3 rounded-2xl bg-brand-soft/40 p-4">
          <h3 className="flex items-center gap-2 font-heading text-base font-semibold">
            <AiMark className="size-6" />
            {proposed.length + answered.length > 0 ? "Postbrain learned from your edit" : "Postbrain is listening"}
          </h3>
          {learned?.note ? <p className="text-sm text-muted-foreground">{learned.note}</p> : null}
          {proposed.length > 0 ? (
            <>
              <p className="text-sm text-muted-foreground">Keep the ones that sound like you. Every future draft follows them.</p>
              <RuleSuggestions projectId={projectId} itemId={post.id} rules={proposed} />
            </>
          ) : null}
          {answered.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {answered.map((r) => (
                <li key={r.id} className="flex items-start gap-2 text-sm">
                  <span className={cn("mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", RULE_KIND_STYLES[r.kind].className)}>
                    {RULE_KIND_STYLES[r.kind].label}
                  </span>
                  <span className={cn("min-w-0 break-words", r.status === "dismissed" && "text-muted-foreground line-through")}>{r.text}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
    </StepFrame>
  );
}

export function PostPreview({ body }: { body: string | null }) {
  return (
    <div className="max-h-80 overflow-y-auto rounded-xl border bg-panel p-4 text-[15px] leading-relaxed break-words whitespace-pre-line">
      {body?.trim() || <span className="text-muted-foreground">This post has no text yet.</span>}
    </div>
  );
}
