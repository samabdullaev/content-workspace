import Link from "next/link";
import { Button } from "@/components/ui/button";
import { RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import { type BrandPulse, dayLabel, type NeedsYouRow } from "@/lib/data/brand-pulse";
import { cn } from "@/lib/utils";
import { ApproveInline } from "./approve-inline";
import { BrandTile } from "./brand-bits";

const ROWS_PER_BRAND = 3;

export function NeedsYou({ pulses }: { pulses: BrandPulse[] }) {
  const groups = pulses.filter((p) => p.needsYou.length > 0);
  const total = groups.reduce((n, p) => n + p.needsYou.length, 0);

  return (
    <section aria-labelledby="needs-you-heading" className="rounded-2xl border bg-card p-4 sm:p-5">
      <h2 id="needs-you-heading" className="flex items-center gap-2 font-heading text-base font-semibold">
        Needs you
        {total > 0 ? <span className="rounded-full bg-muted px-2 text-xs font-medium">{total}</span> : null}
      </h2>

      {groups.length === 0 ? (
        <div className="hatch mt-3 rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          Nothing needs you today. Enjoy the quiet.
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-4">
          {groups.map((p) => {
            const more = p.needsYou.length - ROWS_PER_BRAND;
            const plan = `/projects/${p.brand.id}/plan`;
            return (
              <div key={p.brand.id}>
                <h3 className="flex items-center gap-2 py-2 text-sm font-semibold">
                  <BrandTile name={p.brand.name} size="sm" />
                  <Link href={`/projects/${p.brand.id}/home`} className="hover:underline">
                    {p.brand.name}
                  </Link>
                  <span className="text-xs font-normal text-muted-foreground">{p.needsYou.length}</span>
                </h3>
                <ul className="flex flex-col divide-y rounded-xl border">
                  {p.needsYou.slice(0, ROWS_PER_BRAND).map((row) => (
                    <NeedsYouItem key={row.id} row={row} />
                  ))}
                </ul>
                {more > 0 ? (
                  <Link href={plan} className="mt-2 inline-block text-sm text-muted-foreground hover:text-foreground">
                    +{more} more in {p.brand.name} →
                  </Link>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function NeedsYouItem({ row }: { row: NeedsYouRow }) {
  const href = `/projects/${row.projectId}/items/${row.id}`;
  const status = STATUS_STYLES[row.status];
  const date = row.dueToday ? "Today" : row.plannedFor ? dayLabel(row.plannedFor, { day: "numeric", month: "short" }) : "No date";

  return (
    <li className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className={cn(
            "w-14 shrink-0 pt-px text-sm",
            row.overdue ? "font-medium text-brand-ink" : row.dueToday ? "font-medium" : "text-muted-foreground",
          )}
        >
          {date}
        </span>
        <Link href={href} className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-sm hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          <span className="flex min-w-0 items-center gap-2">
            {row.rubric ? (
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase", RUBRIC_COLOR_STYLES[row.rubric.color].className)}>
                {row.rubric.name}
              </span>
            ) : null}
            <span className="truncate text-sm font-medium">{row.title}</span>
          </span>
          <span className="text-xs text-muted-foreground">
            {row.overdue ? "Overdue · " : ""}
            {row.reason}
          </span>
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs whitespace-nowrap", status.className)}>
          {status.symbol} {status.label}
        </span>
        <Button variant="outline" size="sm" className="max-sm:h-11 max-sm:flex-1" nativeButton={false} render={<Link href={href} />}>
          {row.verb}
        </Button>
        {row.status === "in_review" ? <ApproveInline itemId={row.id} title={row.title} /> : null}
      </div>
    </li>
  );
}
