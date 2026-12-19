import Link from "next/link";
import type { MonthPlanStats } from "./month-stats";

type Card = { label: string; value: string; helper: string; href?: string; progress?: number };

function StatCard({ card }: { card: Card }) {
  const body = (
    <>
      <span className="text-sm text-muted-foreground">{card.label}</span>
      <span className="font-heading text-2xl font-semibold tabular-nums">{card.value}</span>
      {card.progress !== undefined ? (
        <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-foreground" style={{ width: `${Math.min(100, Math.round(card.progress * 100))}%` }} />
        </span>
      ) : null}
      <span className="text-xs text-muted-foreground">{card.helper}</span>
    </>
  );
  const className = "flex h-full flex-col gap-1 rounded-xl border bg-card p-4";
  return (
    <li>
      {card.href ? (
        <Link href={card.href} className={`${className} transition-colors hover:bg-muted/40`}>
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}

/** Top of Results: how the month went. Planned and rules open the page that owns the number. */
export function MonthCards({
  projectId,
  month,
  isCurrentMonth,
  stats,
  published,
  withResults,
}: {
  projectId: string;
  month: string;
  isCurrentMonth: boolean;
  stats: MonthPlanStats;
  published: number;
  withResults: number;
}) {
  const base = `/projects/${projectId}`;
  const plan = isCurrentMonth ? `${base}/plan` : `${base}/plan?month=${month}`;
  const cards: Card[] = [
    stats.target > 0
      ? { label: "Planned", value: `${stats.planned} of ${stats.target}`, helper: "posts on the calendar, against your pillars' goal", href: plan, progress: stats.planned / stats.target }
      : { label: "Planned", value: String(stats.planned), helper: "posts on the calendar · set a goal in Pillars", href: plan },
    { label: "Published", value: String(published), helper: "posts that went out" },
    { label: "Results logged", value: String(withResults), helper: "published posts with views or reactions added" },
    { label: "Rules learned", value: String(stats.rulesLearned), helper: "from your edits and results", href: `${base}/brain` },
  ];
  return (
    <ul aria-label="This month" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <StatCard key={card.label} card={card} />
      ))}
    </ul>
  );
}
