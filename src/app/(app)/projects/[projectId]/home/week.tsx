import Link from "next/link";
import { PlatformMark } from "@/components/app/platform-mark";
import { STATUS_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { AddIdeaPopover } from "./row-popovers";
import { SectionTitle } from "./section-title";
import type { HomeItem, WeekDay } from "./types";

// Dates are brand-day strings, so format them as UTC to avoid timezone drift.
function dayParts(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return {
    weekday: d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }),
    day: d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "UTC" }),
  };
}

/** One post on a day: platform · title · status word. */
function PostChip({ projectId, item }: { projectId: string; item: HomeItem }) {
  const status = STATUS_STYLES[item.status];
  return (
    <li>
      <Link
        href={`/projects/${projectId}/items/${item.id}`}
        title={item.title}
        className="flex min-h-9 min-w-0 items-center gap-2 rounded-lg border bg-background px-2 py-1.5 text-sm transition-colors hover:bg-muted/50"
      >
        <PlatformMark platform={item.channel?.platform} channelName={item.channel?.name} size={14} />
        <span className="min-w-0 flex-1 truncate">{item.title}</span>
        <span className="shrink-0 text-xs text-muted-foreground">{status.label}</span>
      </Link>
    </li>
  );
}

function DayRow({ projectId, day, isToday }: { projectId: string; day: WeekDay; isToday: boolean }) {
  const { weekday, day: num } = dayParts(day.iso);
  const empty = day.items.length === 0 && day.campaigns.length === 0;
  return (
    <li className="flex min-w-0 gap-3 border-b py-2.5 last:border-b-0">
      <div className="flex w-11 shrink-0 flex-col items-center pt-0.5 leading-tight">
        <span className={cn("text-[11px] font-medium uppercase", isToday ? "text-brand-ink" : "text-muted-foreground")}>{isToday ? "Today" : weekday}</span>
        <span className={cn("text-base font-semibold tabular-nums", isToday && "text-brand-ink")}>{num}</span>
      </div>
      {empty ? (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
          <span>Nothing planned ·</span>
          <AddIdeaPopover projectId={projectId} iso={day.iso} label="Add" className="h-10 px-2 sm:h-7" />
        </div>
      ) : (
        <ul className="flex min-w-0 flex-1 flex-col gap-1.5">
          {day.campaigns.map((c) => (
            <li key={c.id}>
              <Link
                href={`/projects/${projectId}/campaigns`}
                className="flex min-h-9 min-w-0 items-center gap-2 rounded-lg border border-dashed px-2 py-1.5 text-sm hover:bg-muted/50"
              >
                <span aria-hidden="true" className="w-3.5 shrink-0 text-center">
                  ✦
                </span>
                <span className="min-w-0 flex-1 truncate">{c.name} starts</span>
                <span className="shrink-0 text-xs text-muted-foreground">Campaign</span>
              </Link>
            </li>
          ))}
          {day.items.map((item) => (
            <PostChip key={item.id} projectId={projectId} item={item} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Right column: the next 7 days as a vertical mini-calendar. */
export function WeekSection({ projectId, today, week }: { projectId: string; today: string; week: WeekDay[] }) {
  return (
    <section aria-labelledby="this-week" className="flex min-w-0 flex-col gap-2 rounded-2xl border bg-card p-4 sm:p-5">
      <SectionTitle
        id="this-week"
        title="This week"
        helper="Your posts for the next 7 days."
        action={
          <Link href={`/projects/${projectId}/plan?view=calendar`} className="text-sm text-muted-foreground hover:text-foreground">
            Open Plan →
          </Link>
        }
      />
      <ol className="flex flex-col">
        {week.map((day) => (
          <DayRow key={day.iso} projectId={projectId} day={day} isToday={day.iso === today} />
        ))}
      </ol>
    </section>
  );
}
