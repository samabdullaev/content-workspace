"use client";

import { XIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  YOUTUBE_TAGS_TOTAL_MAX,
  YOUTUBE_THUMBNAIL_WORDS_MAX,
  YOUTUBE_TITLE_MAX,
  formatChapters,
  parseChapters,
  wordCount,
  youtubeFieldsSchema,
  youtubeTagsLength,
  type YoutubeFields as Fields,
} from "@/lib/platform-specs";
import { cn } from "@/lib/utils";
import { updatePlatformFields } from "./actions";

const DELAY_MS = 800;

function Counter({ used, max, unit = "" }: { used: number; max: number; unit?: string }) {
  return (
    <span className={cn("font-mono text-xs", used > max ? "text-destructive" : "text-muted-foreground")}>
      {used} / {max}
      {unit}
    </span>
  );
}

function Label({ htmlFor, children, extra }: { htmlFor: string; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {children}
      </label>
      {extra}
    </div>
  );
}

/**
 * YouTube extras stored in content_items.platform_fields. The post body is the description.
 * Every change is checked with the same zod schema the server uses; only valid fields are saved.
 */
export function YoutubeFields({
  projectId,
  itemId,
  initial,
  description,
  editable,
  onChange,
}: {
  projectId: string;
  itemId: string;
  initial: Fields;
  description: string;
  editable: boolean;
  onChange: (fields: Fields) => void;
}) {
  const [fields, setFields] = useState<Fields>(initial);
  const [chaptersText, setChaptersText] = useState(formatChapters(initial.chapters));
  const [tagDraft, setTagDraft] = useState("");
  const [tagError, setTagError] = useState<string>();
  const [state, setState] = useState<{ kind: "idle" | "saving" | "saved" | "invalid" | "error"; message?: string }>({ kind: "idle" });
  const queued = useRef<Fields | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    const next = queued.current;
    queued.current = null;
    if (!next) return;
    setState({ kind: "saving" });
    try {
      const result = await updatePlatformFields(projectId, itemId, next);
      setState(result.error ? { kind: "error", message: result.error } : { kind: "saved" });
    } catch (err) {
      console.error("platform fields save failed:", err);
      setState({ kind: "error", message: "Couldn't reach the server." });
    }
  }, [projectId, itemId]);

  // Send anything still queued when leaving the post.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);
  useEffect(() => () => void saveRef.current(), []);

  function update(next: Fields) {
    setFields(next);
    onChange(next);
    const parsed = youtubeFieldsSchema.safeParse(next);
    if (!parsed.success) {
      clearTimeout(timer.current);
      queued.current = null;
      setState({ kind: "invalid", message: parsed.error.issues[0]?.message });
      return;
    }
    queued.current = parsed.data;
    setState({ kind: "idle" });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), DELAY_MS);
  }

  function addTags(raw: string) {
    const incoming = raw
      .split(",")
      .map((t) => t.replace(/^#/, "").trim())
      .filter(Boolean);
    if (incoming.length === 0) return;
    const tags = [...fields.tags];
    for (const tag of incoming) if (!tags.includes(tag)) tags.push(tag.slice(0, 100));
    if (youtubeTagsLength(tags) > YOUTUBE_TAGS_TOTAL_MAX) {
      setTagError(`That goes over ${YOUTUBE_TAGS_TOTAL_MAX} characters of tags. Remove one first.`);
      return;
    }
    setTagError(undefined);
    setTagDraft("");
    update({ ...fields, tags });
  }

  function copy(text: string, what: string) {
    navigator.clipboard.writeText(text).then(
      () => toast.success(`${what} copied.`),
      () => toast.error("Couldn't copy. Select the text and copy it by hand."),
    );
  }

  const brief = fields.thumbnail_brief;
  const thumbWords = wordCount(brief.text);
  const chapterBlock = formatChapters(fields.chapters);
  const fullDescription = chapterBlock ? `${description.trimEnd()}\n\n${chapterBlock}` : description;

  return (
    <section aria-label="YouTube details" className="flex flex-col gap-4 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">YouTube details</h2>
        <span
          aria-live="polite"
          className={cn("text-xs", state.kind === "invalid" || state.kind === "error" ? "text-destructive" : "text-muted-foreground")}
        >
          {state.kind === "saving"
            ? "Saving…"
            : state.kind === "saved"
              ? "Saved"
              : state.kind === "invalid"
                ? `Not saved: ${state.message}`
                : state.kind === "error"
                  ? `Couldn't save: ${state.message}`
                  : null}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="yt-title" extra={<Counter used={fields.title.length} max={YOUTUBE_TITLE_MAX} />}>
          Video title
        </Label>
        <Input
          id="yt-title"
          value={fields.title}
          readOnly={!editable}
          maxLength={YOUTUBE_TITLE_MAX}
          placeholder="Main keyword first, under 100 characters"
          onChange={(e) => update({ ...fields, title: e.target.value })}
          onBlur={() => void save()}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="yt-tags" extra={<Counter used={youtubeTagsLength(fields.tags)} max={YOUTUBE_TAGS_TOTAL_MAX} />}>
          Tags
        </Label>
        {fields.tags.length ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
            {fields.tags.map((tag) => (
              <li key={tag} className="flex max-w-full items-center gap-1 rounded-full border bg-muted/50 py-0.5 pr-1 pl-2.5 text-xs">
                <span className="truncate">{tag}</span>
                {editable ? (
                  <button
                    type="button"
                    aria-label={`Remove tag ${tag}`}
                    onClick={() => {
                      update({ ...fields, tags: fields.tags.filter((t) => t !== tag) });
                      setTagError(undefined);
                    }}
                    className="flex size-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
                  >
                    <XIcon className="size-3" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        {editable ? (
          <Input
            id="yt-tags"
            value={tagDraft}
            placeholder="Type a tag, press Enter or comma"
            onChange={(e) => {
              const value = e.target.value;
              if (value.includes(",")) addTags(value);
              else setTagDraft(value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTags(tagDraft);
              }
            }}
            onBlur={() => {
              addTags(tagDraft);
              void save();
            }}
          />
        ) : null}
        {tagError ? (
          <p role="alert" className="text-xs text-destructive">
            {tagError}
          </p>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">Thumbnail brief</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="yt-thumb-subject" className="text-xs text-muted-foreground">
              Subject
            </label>
            <Input
              id="yt-thumb-subject"
              value={brief.subject}
              readOnly={!editable}
              maxLength={200}
              placeholder="Speaker on stage"
              onChange={(e) => update({ ...fields, thumbnail_brief: { ...brief, subject: e.target.value } })}
              onBlur={() => void save()}
            />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="yt-thumb-text" className="text-xs text-muted-foreground">
                Text on it
              </label>
              <Counter used={thumbWords} max={YOUTUBE_THUMBNAIL_WORDS_MAX} unit=" words" />
            </div>
            <Input
              id="yt-thumb-text"
              value={brief.text}
              readOnly={!editable}
              maxLength={60}
              aria-invalid={thumbWords > YOUTUBE_THUMBNAIL_WORDS_MAX || undefined}
              placeholder="4 words at most"
              onChange={(e) => update({ ...fields, thumbnail_brief: { ...brief, text: e.target.value } })}
              onBlur={() => void save()}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="yt-thumb-emotion" className="text-xs text-muted-foreground">
              Emotion
            </label>
            <Input
              id="yt-thumb-emotion"
              value={brief.emotion}
              readOnly={!editable}
              maxLength={60}
              placeholder="Surprise"
              onChange={(e) => update({ ...fields, thumbnail_brief: { ...brief, emotion: e.target.value } })}
              onBlur={() => void save()}
            />
          </div>
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="yt-chapters" extra={<span className="text-xs text-muted-foreground">Optional</span>}>
          Chapters
        </Label>
        <Textarea
          id="yt-chapters"
          value={chaptersText}
          readOnly={!editable}
          placeholder={"0:00 Intro\n1:30 The demo\n6:45 Q&A"}
          onChange={(e) => {
            setChaptersText(e.target.value);
            const chapters = parseChapters(e.target.value);
            update({ ...fields, chapters: chapters.length ? chapters : undefined });
          }}
          onBlur={() => void save()}
          className="min-h-20 font-mono text-xs md:text-xs"
        />
        <p className="text-xs text-muted-foreground">One per line. They are added to the end of the description when you copy it.</p>
      </div>

      <div className="flex flex-wrap gap-2 border-t pt-3">
        <Button size="sm" variant="outline" disabled={!fields.title.trim()} onClick={() => copy(fields.title, "Title")}>
          Copy title
        </Button>
        <Button size="sm" variant="outline" disabled={!description.trim()} onClick={() => copy(fullDescription, "Description")}>
          Copy description
        </Button>
        <Button size="sm" variant="outline" disabled={fields.tags.length === 0} onClick={() => copy(fields.tags.join(", "), "Tags")}>
          Copy tags
        </Button>
      </div>
    </section>
  );
}
