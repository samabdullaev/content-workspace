"use client";

import { ChevronDownIcon, Loader2Icon, MoreHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { formatDay } from "@/components/app/controls/date-picker";
import { PlatformMark } from "@/components/app/platform-mark";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { approveItem, archiveItem, moveItems, publishFromHome, returnToReview, sendBackItem, unapproveItem, writeDrafts } from "./actions";
import { MoveDialog, NotesPopover, ScheduleDialog } from "./row-popovers";
import type { HomeItem } from "./types";

type Primary = "notes" | "drafts" | "pick" | "open" | "approve" | "publish" | "none";

function primaryFor(item: HomeItem): Primary {
  switch (item.status) {
    case "idea":
      return item.hasNotes ? "drafts" : "notes";
    case "drafting":
      if (item.optionCount === 0) return "drafts";
      return item.hasChosen ? "open" : "pick";
    case "in_review":
      return "approve";
    case "approved":
      return "publish";
    default:
      return "none";
  }
}

function daysLate(plannedFor: string, today: string) {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${plannedFor}T00:00:00Z`)) / 86_400_000);
}

// 40px tap targets on phones, compact on desktop.
const ACTION_SIZE = "h-10 sm:h-8";

/** One post that needs the user: platform · title / meta · one primary action · ⋯. */
export function ItemRow({ projectId, item, today }: { projectId: string; item: HomeItem; today: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [peekOpen, setPeekOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const base = `/projects/${projectId}`;
  const editorHref = `${base}/items/${item.id}`;
  const primary = primaryFor(item);
  const late = item.plannedFor && item.plannedFor < today ? daysLate(item.plannedFor, today) : 0;

  const act = (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    startTransition(async () => {
      try {
        await fn();
      } finally {
        setBusy(null);
      }
    });
  };

  const approve = () =>
    act("Approving…", async () => {
      const res = await approveItem(projectId, item.id);
      if (res.error) return void toast.error(res.error);
      const undo = async () => {
        const back = await unapproveItem(projectId, item.id);
        if (back.error) toast.error(back.error);
        else toast("Back in review");
      };
      toast.success("Approved", { description: item.title, action: { label: "Undo", onClick: () => void undo() } });
    });

  const sendBack = () =>
    act("Sending back…", async () => {
      const res = await sendBackItem(projectId, item.id);
      if (res.error) return void toast.error(res.error);
      const undo = async () => {
        const back = await returnToReview(projectId, item.id);
        if (back.error) toast.error(back.error);
      };
      toast("Sent back to drafting", { description: item.title, action: { label: "Undo", onClick: () => void undo() } });
    });

  const drafts = () =>
    act("Writing 3 options…", async () => {
      const res = await writeDrafts(projectId, item.id);
      if (res.error) return void toast.error(res.error);
      toast.success("Drafts ready · pick one", { description: item.title, action: { label: "Open", onClick: () => router.push(editorHref) } });
    });

  const publish = () =>
    act("Publishing…", async () => {
      const res = await publishFromHome(projectId, item.id);
      if (res.error) {
        toast.error(res.error, res.error.includes("Channels") ? { action: { label: "Channels", onClick: () => router.push(`${base}/channels`) } } : undefined);
        return;
      }
      const url = res.url;
      toast.success("Published", url ? { action: { label: "View in Telegram", onClick: () => window.open(url, "_blank", "noopener") } } : undefined);
    });

  const archive = () =>
    act("Archiving…", async () => {
      const res = await archiveItem(projectId, item.id);
      if (res.error) toast.error(res.error);
      else toast("Archived", { description: item.title });
    });

  const move = (iso: string) => {
    if (!iso || iso === item.plannedFor) return;
    const previous = item.plannedFor;
    act("Moving…", async () => {
      const res = await moveItems(projectId, [{ id: item.id, planned_for: iso }]);
      if (res.error) return void toast.error(res.error);
      const undo = async () => {
        const back = await moveItems(projectId, [{ id: item.id, planned_for: previous }]);
        if (back.error) toast.error(back.error);
      };
      toast(`Moved to ${formatDay(iso)}`, { description: item.title, action: { label: "Undo", onClick: () => void undo() } });
    });
  };

  const copy = async () => {
    if (!item.body) return;
    try {
      await navigator.clipboard.writeText(item.body);
      toast.success("Post text copied");
    } catch {
      toast.error("Couldn't copy. Open the editor to copy the text.");
    }
  };

  const rubricBar = item.rubric ? RUBRIC_COLOR_STYLES[item.rubric.color].bar : null;

  return (
    <li
      data-home-row
      tabIndex={0}
      aria-label={`${item.title}: ${item.reason}`}
      className="flex flex-col rounded-lg outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <div className="flex min-w-0 flex-col gap-2 px-2 py-2.5 sm:flex-row sm:items-center sm:gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <PlatformMark platform={item.channel?.platform} channelName={item.channel?.name} size={16} className="mt-0.5" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Tooltip>
              <TooltipTrigger
                render={<Link href={editorHref} tabIndex={-1} className="line-clamp-2 text-sm font-medium break-words hover:underline sm:line-clamp-1" />}
              >
                {item.title}
              </TooltipTrigger>
              <TooltipContent className="max-w-80">{item.title}</TooltipContent>
            </Tooltip>
            <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              {item.rubric && rubricBar ? (
                <>
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: rubricBar }} />
                  <span className="max-w-[40%] shrink-0 truncate">{item.rubric.name}</span>
                  <span aria-hidden="true">·</span>
                </>
              ) : null}
              <span className={cn("min-w-0 truncate", busy && "animate-pulse text-foreground")}>{busy ?? item.reason}</span>
              {late > 0 ? <span className="shrink-0 font-medium text-brand-ink">· {late === 1 ? "1 day late" : `${late} days late`}</span> : null}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:shrink-0">
          <div className="min-w-0 flex-1 sm:flex-none [&>*]:w-full sm:[&>*]:w-auto">
            <PrimaryAction
              primary={primary}
              projectId={projectId}
              item={item}
              editorHref={editorHref}
              pending={pending}
              onDrafts={drafts}
              onApprove={approve}
              onPublish={publish}
              onSchedule={() => setScheduleOpen(true)}
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" className="size-10 shrink-0 sm:size-8" aria-label={`More for ${item.title}`} />}>
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {item.status === "in_review" ? <DropdownMenuItem onClick={() => setPeekOpen((o) => !o)}>{peekOpen ? "Hide post text" : "Read post here"}</DropdownMenuItem> : null}
              <DropdownMenuItem onClick={() => setMoveOpen(true)}>Move date…</DropdownMenuItem>
              <DropdownMenuItem render={<Link href={editorHref} />}>Open editor</DropdownMenuItem>
              {item.body ? <DropdownMenuItem onClick={() => void copy()}>Copy text</DropdownMenuItem> : null}
              {item.status === "in_review" ? <DropdownMenuItem onClick={sendBack}>Send back to drafting</DropdownMenuItem> : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={archive}>
                Archive
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {peekOpen && item.status === "in_review" ? (
        <div className="mx-2 mb-2.5 flex flex-col gap-3 rounded-lg border bg-card p-3 sm:ml-8">
          <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
            {item.body?.trim() ? item.body : <span className="text-muted-foreground">This post has no text yet.</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" className={ACTION_SIZE} disabled={pending} onClick={approve}>
              Approve
            </Button>
            <Button size="sm" variant="outline" className={ACTION_SIZE} disabled={pending} onClick={sendBack}>
              Send back
            </Button>
          </div>
        </div>
      ) : null}

      <MoveDialog item={item} open={moveOpen} onOpenChange={setMoveOpen} onMove={move} />
      {item.status === "approved" ? <ScheduleDialog projectId={projectId} item={item} today={today} open={scheduleOpen} onOpenChange={setScheduleOpen} /> : null}
    </li>
  );
}

function PrimaryAction({
  primary,
  projectId,
  item,
  editorHref,
  pending,
  onDrafts,
  onApprove,
  onPublish,
  onSchedule,
}: {
  primary: Primary;
  projectId: string;
  item: HomeItem;
  editorHref: string;
  pending: boolean;
  onDrafts: () => void;
  onApprove: () => void;
  onPublish: () => void;
  onSchedule: () => void;
}) {
  const spinner = pending ? <Loader2Icon className="animate-spin" /> : null;
  switch (primary) {
    case "notes":
      return <NotesPopover projectId={projectId} item={item} className={ACTION_SIZE} />;
    case "drafts":
      return (
        <Button size="sm" variant="outline" className={ACTION_SIZE} data-primary disabled={pending} onClick={onDrafts}>
          {spinner}
          Write drafts
        </Button>
      );
    case "pick":
    case "open":
      return (
        <Button size="sm" variant="outline" className={ACTION_SIZE} data-primary nativeButton={false} render={<Link href={editorHref} />}>
          {primary === "pick" ? "Pick a draft" : "Open"}
        </Button>
      );
    case "approve":
      return (
        <Button size="sm" className={ACTION_SIZE} data-primary disabled={pending} onClick={onApprove}>
          {spinner}
          Approve
        </Button>
      );
    case "publish":
      return (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="sm" className={ACTION_SIZE} data-primary disabled={pending} />}>
            {spinner}
            Publish <ChevronDownIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={onPublish}>Publish now</DropdownMenuItem>
            <DropdownMenuItem onClick={onSchedule}>Schedule…</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    case "none":
      return null;
  }
}

/** One line in "This week": day is shown by the parent; here platform · title · status. */
export function WeekLine({ projectId, item }: { projectId: string; item: HomeItem }) {
  const status = STATUS_STYLES[item.status];
  return (
    <li>
      <Link href={`/projects/${projectId}/items/${item.id}`} className="flex min-w-0 items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted/50">
        <PlatformMark platform={item.channel?.platform} channelName={item.channel?.name} size={16} />
        <span className="min-w-0 flex-1 truncate text-sm" title={item.title}>
          {item.title}
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">
          <span aria-hidden="true">{status.symbol}</span> {status.label}
        </span>
      </Link>
    </li>
  );
}
