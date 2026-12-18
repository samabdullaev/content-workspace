"use client";

import { ChevronDownIcon, Loader2Icon, MoreHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { DatePicker, formatDay } from "@/components/app/controls/date-picker";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  approveItem,
  archiveItem,
  cancelFromHome,
  moveItems,
  publishFromHome,
  returnToReview,
  sendBackItem,
  unapproveItem,
  writeDrafts,
} from "./actions";
import { useHome } from "./home-context";
import { NotesPopover, ScheduleDialog } from "./row-popovers";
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

/** Small keycap that fades in on row hover/focus; space is always reserved so nothing shifts. */
export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "hidden rounded border border-current/20 px-1 font-sans text-[10px] leading-4 opacity-0 transition-opacity lg:inline group-hover/row:opacity-70 group-focus-within/row:opacity-70",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function useRowAction() {
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<void>) => startTransition(fn);
  return { pending, run };
}

export function ItemRow({ projectId, item, today }: { projectId: string; item: HomeItem; today: string }) {
  const { setUndo } = useHome();
  const router = useRouter();
  const { pending, run } = useRowAction();
  const [busy, setBusy] = useState<string | null>(null);
  const [peekOpen, setPeekOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const base = `/projects/${projectId}`;
  const editorHref = `${base}/items/${item.id}`;
  const primary = primaryFor(item);
  const status = STATUS_STYLES[item.status];
  const late = item.plannedFor && item.plannedFor < today && item.status !== "published" ? daysLate(item.plannedFor, today) : 0;

  const act = (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    run(async () => {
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
      setUndo(() => void undo());
      toast.success("Approved", { description: item.title, action: { label: "Undo (Z)", onClick: () => void undo() } });
    });

  const sendBack = () =>
    act("Sending back…", async () => {
      const res = await sendBackItem(projectId, item.id);
      if (res.error) return void toast.error(res.error);
      const undo = async () => {
        const back = await returnToReview(projectId, item.id);
        if (back.error) toast.error(back.error);
      };
      setUndo(() => void undo());
      toast("Sent back to drafting", { description: item.title, action: { label: "Undo (Z)", onClick: () => void undo() } });
    });

  const drafts = () =>
    act("Writing 3 options…", async () => {
      const res = await writeDrafts(projectId, item.id);
      if (res.error) return void toast.error(res.error);
      toast.success("Drafts ready · pick one", {
        description: item.title,
        action: { label: "Open", onClick: () => router.push(editorHref) },
      });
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

  const cancel = () =>
    act("Cancelling…", async () => {
      const res = await cancelFromHome(projectId, item.id);
      if (res.error) toast.error(res.error);
      else toast("Schedule cancelled · back to Ready to publish");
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
      setUndo(() => void undo());
      toast(`Moved to ${formatDay(iso)}`, { description: item.title, action: { label: "Undo (Z)", onClick: () => void undo() } });
    });
  };

  const canArchive = ["idea", "drafting", "in_review", "approved"].includes(item.status);
  const canMove = item.status !== "published" && item.status !== "scheduled";

  return (
    <li
      id={`row-${item.id}`}
      data-home-row
      tabIndex={0}
      aria-label={`${item.title}: ${status.label}`}
      className="group/row flex flex-col rounded-lg outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <div className="flex min-w-0 flex-col gap-2 px-2 py-2.5 sm:flex-row sm:items-center sm:gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <Tooltip>
            <TooltipTrigger
              render={
                <span
                  className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] leading-none", status.className)}
                  aria-label={status.label}
                />
              }
            >
              {status.symbol}
            </TooltipTrigger>
            <TooltipContent>{status.label}</TooltipContent>
          </Tooltip>
          <div className="flex min-w-0 flex-1 flex-col">
            <Tooltip>
              <TooltipTrigger
                render={<Link href={editorHref} data-open className="truncate text-sm font-medium hover:underline" tabIndex={-1} />}
              >
                {item.title}
              </TooltipTrigger>
              <TooltipContent className="max-w-80">{item.title}</TooltipContent>
            </Tooltip>
            <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              {item.rubric ? (
                <>
                  <span
                    aria-hidden="true"
                    className={cn("size-2 shrink-0 rounded-full ring-1 ring-current", RUBRIC_COLOR_STYLES[item.rubric.color].className)}
                  />
                  <Link href={`${base}/plan?rubric=${item.rubric.id}`} tabIndex={-1} className="shrink-0 hover:text-foreground">
                    {item.rubric.name}
                  </Link>
                  <span aria-hidden="true">·</span>
                </>
              ) : null}
              <span className={cn("truncate", busy && "animate-pulse text-foreground")}>{busy ?? item.reason}</span>
              {late > 0 ? (
                <span className="shrink-0 font-medium text-brand-ink">
                  · {late === 1 ? "1 day late" : `${late} days late`}
                </span>
              ) : null}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:shrink-0 sm:flex-nowrap">
          {canMove ? (
            <span data-move className="min-w-0">
              <DatePicker
                aria-label={`Move ${item.title}`}
                value={item.plannedFor ?? ""}
                placeholder="No date"
                clearable={false}
                onChange={move}
                className="h-8 w-auto gap-1.5 px-2.5 text-xs"
              />
            </span>
          ) : null}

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

          {primary === "approve" ? (
            <Button size="sm" variant="ghost" data-peek aria-expanded={peekOpen} onClick={() => setPeekOpen((o) => !o)}>
              {peekOpen ? "Hide" : "Peek"} <Kbd>Space</Kbd>
            </Button>
          ) : null}

          <DropdownMenu>
            <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={`More for ${item.title}`} />}>
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem render={<Link href={editorHref} />}>
                Open editor <DropdownMenuShortcut>O</DropdownMenuShortcut>
              </DropdownMenuItem>
              {item.status === "in_review" ? (
                <DropdownMenuItem onClick={sendBack}>
                  Send back to drafting <DropdownMenuShortcut>R</DropdownMenuShortcut>
                </DropdownMenuItem>
              ) : null}
              {item.status === "approved" ? <DropdownMenuItem onClick={() => setScheduleOpen(true)}>Schedule…</DropdownMenuItem> : null}
              {item.status === "scheduled" ? <DropdownMenuItem onClick={cancel}>Cancel schedule</DropdownMenuItem> : null}
              {canArchive ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={archive}>
                    Archive
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {peekOpen && primary === "approve" ? (
        <div className="mx-2 mb-2.5 flex sm:ml-11 flex-col gap-3 rounded-lg border bg-card p-3">
          <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
            {item.peek ? item.peek : <span className="text-muted-foreground">This post has no text yet.</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={pending} onClick={approve}>
              Approve
            </Button>
            <Button size="sm" variant="outline" data-sendback disabled={pending} onClick={sendBack}>
              Send back
            </Button>
            <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={editorHref} />}>
              Open editor
            </Button>
          </div>
        </div>
      ) : null}

      {item.status === "approved" ? (
        <ScheduleDialog projectId={projectId} item={item} today={today} open={scheduleOpen} onOpenChange={setScheduleOpen} />
      ) : null}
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
      return <NotesPopover projectId={projectId} item={item} />;
    case "drafts":
      return (
        <Button size="sm" variant="outline" data-primary disabled={pending} onClick={onDrafts}>
          {spinner}
          Write drafts <Kbd>↵</Kbd>
        </Button>
      );
    case "pick":
    case "open":
      return (
        <Button size="sm" variant="outline" data-primary nativeButton={false} render={<Link href={editorHref} />}>
          {primary === "pick" ? "Pick a draft" : "Open"} <Kbd>↵</Kbd>
        </Button>
      );
    case "approve":
      return (
        <Button size="sm" data-primary data-approve disabled={pending} onClick={onApprove}>
          {spinner}
          Approve <Kbd>A</Kbd>
        </Button>
      );
    case "publish":
      return (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="sm" data-primary disabled={pending} />}>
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
