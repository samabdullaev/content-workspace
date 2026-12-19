"use client";

import { ListPlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { nextFreeSlot, queueItem } from "@/app/(app)/projects/[projectId]/queue-actions";
import { Button } from "@/components/ui/button";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * "Add to queue": approved posts are scheduled into the channel's next free posting time;
 * posts still being written are planned for that time's day. Slot logic lives in queue-actions.ts only.
 *
 * Editor use (owned by the editor agent): approved state, next to "Schedule…":
 *   <QueueButton projectId={projectId} itemId={item.id} channelId={item.channel_id} status={status} showNext variant="default" />
 * and for non-approved posts as a secondary "Plan for next free slot" (label="Plan for next free slot").
 */
export function QueueButton({
  projectId,
  itemId,
  channelId,
  status,
  showNext = false,
  label,
  variant = "outline",
  size = "sm",
  className,
  onQueued,
}: {
  projectId: string;
  itemId: string;
  channelId: string | null;
  status: string;
  /** Fetch and show the next free time in the label ("Add to queue · Wed 23 Dec, 19:00"). One request per mount. */
  showNext?: boolean;
  label?: string;
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "xs" | "sm" | "default";
  className?: string;
  onQueued?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [nextLabel, setNextLabel] = useState<string>();
  const t = useT();
  const approved = status === "approved";
  const text = label ?? (approved ? t("Add to queue") : t("Plan for next free slot"));

  useEffect(() => {
    if (!showNext || !channelId) return;
    let cancelled = false;
    nextFreeSlot(projectId, channelId, itemId).then((r) => {
      if (!cancelled) setNextLabel(r.slot?.label);
    });
    return () => {
      cancelled = true;
    };
  }, [showNext, projectId, channelId, itemId]);

  function queue() {
    if (!channelId) {
      toast.error(t("Pick a channel for this post first."));
      return;
    }
    startTransition(async () => {
      const result = await queueItem(projectId, itemId);
      if (result.error || !result.slot) {
        const needsTimes = result.error === t("Set posting times for this channel first (Channels page).");
        toast.error(result.error ?? t("Couldn't queue this post."), {
          action: needsTimes ? { label: t("Set times"), onClick: () => router.push(`/projects/${projectId}/channels`) } : undefined,
        });
        return;
      }
      toast.success(
        result.mode === "schedule"
          ? t("Scheduled for {when}", { when: result.slot.label })
          : t("Planned for {day} ({time} slot)", { day: result.slot.label.split(",")[0], time: result.slot.time }),
      );
      onQueued?.();
    });
  }

  return (
    <Button type="button" variant={variant} size={size} disabled={pending} onClick={queue} className={cn("gap-1.5", className)}>
      <ListPlusIcon />
      <span className="truncate">
        {pending ? t("Queuing…") : text}
        {!pending && nextLabel ? <span className="font-normal opacity-70"> · {nextLabel}</span> : null}
      </span>
    </Button>
  );
}
