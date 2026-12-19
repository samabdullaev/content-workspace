"use client";

import { PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { DatePicker, brandTodayIso, formatDay } from "@/components/app/controls/date-picker";
import { SelectField } from "@/components/app/controls/select-field";
import { PlatformMark } from "@/components/app/platform-mark";
import { RepeatPicker } from "@/components/app/repeat-picker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { newPostOptions, type NewPostOptions } from "@/app/(app)/projects/[projectId]/new-post-actions";
import { createItem } from "@/app/(app)/projects/[projectId]/plan/actions";
import { RUBRIC_COLOR_STYLES } from "@/lib/constants";
import { repeatLabel, weekdayOf, type RepeatRule } from "@/lib/recurrence";
import { cn } from "@/lib/utils";

/** Fired by the ⌘K palette's shortcuts (C, Shift+N) to open this dialog from anywhere in a brand. */
export const NEW_POST_EVENT = "postbrain:new-post";

/**
 * The sidebar's always-visible New post button and its quick-create dialog.
 * Saving reuses Plan's createItem (same rules, same revalidation); repeat uses the same action.
 */
export function NewPostButton({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = (e: Event) => {
      e.preventDefault(); // tells the palette the dialog took it
      setOpen(true);
    };
    window.addEventListener(NEW_POST_EVENT, onOpen);
    return () => window.removeEventListener(NEW_POST_EVENT, onOpen);
  }, []);

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip="New post (Shift N)"
            onClick={() => setOpen(true)}
            className="h-9 cursor-pointer bg-foreground font-medium text-background shadow-[0_1px_2px_rgba(17,17,17,0.12)] hover:bg-foreground/90 hover:text-background active:bg-foreground/90 active:text-background group-data-[collapsible=icon]:size-8!"
          >
            <PlusIcon />
            <span>New post</span>
            <kbd className="ml-auto rounded border border-background/25 px-1.5 font-sans text-[11px] text-background/75 group-data-[collapsible=icon]:hidden">
              ⇧N
            </kbd>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New post</DialogTitle>
            <DialogDescription>Jot the idea down now. Drafts can wait, or start them right away.</DialogDescription>
          </DialogHeader>
          {open ? <NewPostForm projectId={projectId} onDone={() => setOpen(false)} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function NewPostForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const router = useRouter();
  const [options, setOptions] = useState<NewPostOptions | null>(null);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [rubricId, setRubricId] = useState("");
  const [channelId, setChannelId] = useState("");
  const channelTouched = useRef(false);
  const [date, setDate] = useState("");
  const [today] = useState(brandTodayIso);
  const [repeat, setRepeat] = useState(false);
  const [rule, setRule] = useState<RepeatRule>({ weekdays: [], weeks: 4 });
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [intent, setIntent] = useState<"save" | "write">("save");

  useEffect(() => {
    let live = true;
    newPostOptions(projectId).then(
      (o) => live && setOptions(o),
      () => live && setOptions({ rubrics: [], channels: [] }),
    );
    return () => {
      live = false;
    };
  }, [projectId]);

  const startsOn = date || today;

  function pickRubric(id: string) {
    setRubricId(id);
    // The pillar's channel is the default until the channel is picked by hand.
    if (!channelTouched.current) setChannelId(options?.rubrics.find((r) => r.id === id)?.channel_id ?? "");
  }

  function toggleRepeat(on: boolean) {
    setRepeat(on);
    if (on && rule.weekdays.length === 0) setRule({ ...rule, weekdays: [weekdayOf(startsOn)] });
  }

  function save(next: "save" | "write") {
    const text = title.trim();
    if (!text) {
      setError("Give the post a title.");
      return;
    }
    if (repeat && rule.weekdays.length === 0) {
      setError("Pick at least one day to repeat on.");
      return;
    }
    setIntent(next);
    startTransition(async () => {
      setError(undefined);
      const result = await createItem(projectId, {
        title: text,
        raw_input: notes.trim() || null,
        rubric_id: rubricId || null,
        channel_id: channelId || null,
        planned_for: date || null,
        ...(repeat ? { repeat: rule } : {}),
      });
      if (result.error || !result.id) {
        setError(result.error ?? "Couldn't add the post. Try again.");
        return;
      }
      const href = `/projects/${projectId}/items/${result.id}`;
      const what = repeat
        ? `${result.count ?? 0} ideas planned, ↻ ${repeatLabel(rule.weekdays)}`
        : date
          ? `Idea saved for ${formatDay(date)}`
          : "Idea saved · no date yet";
      onDone();
      if (next === "write") {
        toast.success(what);
        router.push(href);
      } else {
        toast.success(what, { action: { label: "Open", onClick: () => router.push(href) } });
      }
    });
  }

  const loading = options === null;

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        save("save");
      }}
    >
      <Input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="What's the post about?"
        aria-label="Title or idea"
        maxLength={200}
        disabled={pending}
      />
      <Textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Notes for the AI (optional): facts, links, the angle you want"
        aria-label="Notes"
        rows={3}
        maxLength={20_000}
        disabled={pending}
        className="max-h-48"
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <SelectField
          aria-label="Pillar"
          value={rubricId}
          onValueChange={pickRubric}
          placeholder={loading ? "Loading pillars…" : "No pillar"}
          disabled={loading || pending}
          options={[
            { value: "", label: "No pillar" },
            ...(options?.rubrics ?? []).map((r) => ({
              value: r.id,
              label: r.name,
              dotClassName: cn(RUBRIC_COLOR_STYLES[r.color].className, "ring-1 ring-foreground/15"),
            })),
          ]}
        />
        <SelectField
          aria-label="Channel"
          value={channelId}
          onValueChange={(v) => {
            channelTouched.current = true;
            setChannelId(v);
          }}
          placeholder={loading ? "Loading channels…" : "No channel"}
          disabled={loading || pending}
          options={[
            { value: "", label: "No channel", icon: <PlatformMark platform={null} size={14} /> },
            ...(options?.channels ?? []).map((c) => ({
              value: c.id,
              label: c.name,
              icon: <PlatformMark platform={c.platform} channelName={c.name} size={14} />,
            })),
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <DatePicker aria-label="Planned date" value={date} onChange={setDate} placeholder="No date" clearable className="w-full sm:w-48" />
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Switch checked={repeat} onCheckedChange={toggleRepeat} aria-label="Repeat weekly" disabled={pending} />
          Repeat weekly
        </label>
      </div>
      {repeat ? (
        <div className="rounded-xl border bg-muted/40 p-3">
          <RepeatPicker value={rule} onChange={setRule} startsOn={startsOn} />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <DialogFooter className="gap-2 sm:justify-between">
        <span className="hidden self-center text-xs text-muted-foreground sm:block">Enter saves the idea</span>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="submit" variant="outline" disabled={pending}>
            {pending && intent === "save" ? "Saving…" : "Save idea"}
          </Button>
          <Button type="button" disabled={pending} onClick={() => save("write")}>
            {pending && intent === "write" ? "Opening…" : "Save & write drafts"}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
