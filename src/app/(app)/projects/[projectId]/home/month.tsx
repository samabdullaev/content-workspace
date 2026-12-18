import Link from "next/link";
import { SectionTitle } from "./section-title";
import type { MonthStats } from "./types";

type Card = { label: string; value: string; helper: string; href: string; progress?: number };

function StatCard({ card }: { card: Card }) {
  return (
    <li>
      <Link href={card.href} className="flex h-full flex-col gap-1 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/40">
        <span className="text-sm text-muted-foreground">{card.label}</span>
        <span className="font-heading text-2xl font-semibold tabular-nums">{card.value}</span>
        {card.progress !== undefined ? (
          <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-foreground" style={{ width: `${Math.min(100, Math.round(card.progress * 100))}%` }} />
          </span>
        ) : null}
        <span className="text-xs text-muted-foreground">{card.helper}</span>
      </Link>
    </li>
  );
}

/** Row 3: how the month is going. Each card opens the page that owns the number. */
export function MonthSection({ projectId, stats }: { projectId: string; stats: MonthStats }) {
  const base = `/projects/${projectId}`;
  const cards: Card[] = [
    stats.target > 0
      ? {
          label: "Planned",
          value: `${stats.planned} of ${stats.target}`,
          helper: "posts on the calendar, against your rubrics' goal",
          href: `${base}/plan`,
          progress: stats.planned / stats.target,
        }
      : { label: "Planned", value: String(stats.planned), helper: "posts on the calendar · set a goal in Rubrics", href: `${base}/plan` },
    { label: "Published", value: String(stats.published), helper: "posts that went out", href: `${base}/plan?status=published` },
    { label: "Results logged", value: String(stats.withResults), helper: "published posts with views or reactions added", href: `${base}/results` },
    { label: "Rules learned", value: String(stats.rulesLearned), helper: "from your edits and results", href: `${base}/brain` },
  ];
  return (
    <section aria-labelledby="this-month" className="flex min-w-0 flex-col gap-3">
      <SectionTitle id="this-month" title="This month" helper={`How ${stats.monthLabel} is going so far.`} />
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <StatCard key={card.label} card={card} />
        ))}
      </ul>
    </section>
  );
}
