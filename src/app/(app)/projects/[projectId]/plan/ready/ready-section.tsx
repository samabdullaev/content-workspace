import Link from "next/link";
import { loadAutopilotStatus } from "@/lib/autopilot/status";
import { loadSetupSteps } from "@/lib/data/setup-progress";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { autopilotLine } from "../autopilot";
import { FailedRow } from "../plan-queue";
import { loadReady } from "./data";
import { ItemRow } from "./item-row";
import { NextStepCard } from "./next-step";
import { ReadyStrip, type ReadyChip } from "./ready-strip";
import type { ReadyItem } from "./types";

function Group({ title, tone, children }: { title: string; tone?: "danger" | "brand"; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col">
      <h3
        className={cn(
          "px-2 py-1 text-[13px] font-semibold",
          tone === "danger" ? "text-destructive" : tone === "brand" ? "text-brand-ink" : "text-muted-foreground",
        )}
      >
        {title}
      </h3>
      <ul className="flex flex-col gap-1">{children}</ul>
    </section>
  );
}

function Items({ projectId, title, items, today, tone }: { projectId: string; title: string; items: ReadyItem[]; today: string; tone?: "brand" }) {
  if (items.length === 0) return null;
  return (
    <Group title={`${title} · ${items.length}`} tone={tone}>
      {items.map((item) => (
        <ItemRow key={item.id} projectId={projectId} item={item} today={today} />
      ))}
    </Group>
  );
}

/**
 * Top of Plan (the brand's main page): what waits on you, from any month. Failed sends, late posts, posts to
 * approve and Autopilot's drafts to pick, each with one action. Hidden down to one line when nothing waits.
 */
export async function ReadySection({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub ?? "";
  const [ready, autopilot, steps] = await Promise.all([loadReady(projectId), loadAutopilotStatus(projectId), loadSetupSteps(projectId, userId)]);
  // loadSetupSteps returns null for reviewers, who can't retry sends or change Autopilot either.
  const canEdit = steps !== null;
  const { groups, failed, today } = ready;
  const channels = new Map(ready.channels.map((c) => [c.id, c]));
  const setupOpen = steps?.some((s) => !s.done) ?? false;

  const chips: ReadyChip[] = [
    { label: "didn't go out", count: failed.length, tone: "danger" },
    { label: "late", count: groups.late.length, tone: "brand" },
    { label: "to approve", count: groups.review.length },
    { label: groups.drafts.length === 1 ? "draft to pick" : "drafts to pick", count: groups.drafts.length },
  ];
  const total = chips.reduce((sum, c) => sum + c.count, 0);
  const aside = (
    <>
      {autopilotLine(autopilot)}{" "}
      <Link href={`/projects/${projectId}/settings/autopilot`} className="font-medium text-foreground underline-offset-4 hover:underline">
        Autopilot
      </Link>
    </>
  );

  if (total === 0 && !setupOpen) {
    return (
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Nothing waits on you.</span> {aside}
      </p>
    );
  }

  return (
    <ReadyStrip chips={chips} aside={aside}>
      {steps && setupOpen ? <NextStepCard projectId={projectId} steps={steps} /> : null}
      {failed.length > 0 ? (
        <Group title={`Didn't go out · ${failed.length}`} tone="danger">
          {failed.map((item) => (
            <FailedRow key={item.id} projectId={projectId} item={item} channel={item.channel_id ? channels.get(item.channel_id) : undefined} canEdit={canEdit} />
          ))}
        </Group>
      ) : null}
      <Items projectId={projectId} title="Late" items={groups.late} today={today} tone="brand" />
      <Items projectId={projectId} title="Waiting for your approval" items={groups.review} today={today} />
      <Items projectId={projectId} title="Drafts ready to pick" items={groups.drafts} today={today} />
    </ReadyStrip>
  );
}
