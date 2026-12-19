import { EllipsisIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PROJECT_TYPE_LABELS, RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import { type BrandPulse, dayLabel } from "@/lib/data/brand-pulse";
import type { T } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { BrandTile, Kbd } from "./brand-bits";

const DAY_MS = 86_400_000;

function daysAgo(iso: string, today: string, t: T) {
  const days = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${iso}T00:00:00Z`)) / DAY_MS);
  if (days <= 0) return t("today");
  if (days === 1) return t("yesterday");
  return t("{count} days ago", { count: days });
}

function CountChip({ value, label, href, urgent }: { value: number; label: string; href: string; urgent?: boolean }) {
  if (value === 0) return null;
  return (
    <Link
      href={href}
      className={cn(
        "relative z-10 inline-flex min-h-7 items-center gap-1.5 rounded-full border bg-card px-2.5 text-xs transition hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none max-sm:min-h-9",
        urgent && "border-[#ffd3bf] bg-[#fff4ee]",
      )}
    >
      <span className={cn("font-heading font-semibold", urgent && "text-brand-ink")}>{value}</span>
      <span className="text-muted-foreground">{label}</span>
    </Link>
  );
}

export function BrandCard({ pulse, today, t }: { pulse: BrandPulse; today: string; t: T }) {
  const { brand, counts, nextPost, month, weeks } = pulse;
  const base = `/projects/${brand.id}`;
  const digit = brand.index < 9 ? String(brand.index + 1) : null;
  const pct = (n: number) => `${(n / month.target) * 100}%`;

  return (
    <article className="group/card relative flex flex-col gap-4 rounded-2xl border bg-card p-4 transition hover:border-foreground/25 hover:shadow-[0_4px_14px_rgba(17,17,17,0.06)] has-[[data-card-link]:focus-visible]:ring-3 has-[[data-card-link]:focus-visible]:ring-ring/50 sm:p-5">
      {/* Header */}
      <header className="flex items-center gap-3">
        <BrandTile name={brand.name} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            href={`${base}/plan`}
            data-card-link
            className="truncate font-heading text-base font-semibold outline-none after:absolute after:inset-0 after:rounded-2xl"
          >
            {brand.name}
          </Link>
          <span className="truncate text-xs text-muted-foreground">
            {t(PROJECT_TYPE_LABELS[brand.type])}
            {brand.role === "reviewer" ? ` · ${t("Reviewer")}` : brand.role === "editor" ? ` · ${t("Editor")}` : ""}
          </span>
        </div>
        {digit ? (
          <span className="hidden sm:inline-flex" title={t("Press {key} to open", { key: digit })}>
            <Kbd>{digit}</Kbd>
          </span>
        ) : null}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon-sm" className="relative z-10 max-sm:size-10" aria-label={t("{name} menu", { name: brand.name })}>
                <EllipsisIcon />
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem render={<Link href={`${base}/plan`} />}>{t("Calendar")}</DropdownMenuItem>
            <DropdownMenuItem render={<Link href={`${base}/plan`} />}>{t("Plan")}</DropdownMenuItem>
            <DropdownMenuItem render={<Link href={`${base}/brain`} />}>{t("Brand brain")}</DropdownMenuItem>
            <DropdownMenuItem render={<Link href={`${base}/channels`} />}>{t("Channels")}</DropdownMenuItem>
            <DropdownMenuItem render={<Link href={`${base}/settings/general`} />}>{t("Settings")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Next post */}
      <div className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">{t("Next post")}</span>
        {nextPost ? (
          <Link
            href={`${base}/items/${nextPost.id}`}
            className="relative z-10 flex min-w-0 flex-col gap-1 rounded-lg hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className={cn("text-sm", nextPost.date === today ? "font-medium text-brand-ink" : "font-medium")}>
              {nextPost.date === today ? t("Today") : dayLabel(nextPost.date, { weekday: "short", day: "numeric", month: "short" })}
              {nextPost.time ? ` · ${nextPost.time}` : ""}
              <span className="font-normal text-muted-foreground"> · {t(STATUS_STYLES[nextPost.status].label)}</span>
            </span>
            <span className="flex min-w-0 items-center gap-2">
              {nextPost.rubric ? (
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase", RUBRIC_COLOR_STYLES[nextPost.rubric.color].className)}>
                  {nextPost.rubric.name}
                </span>
              ) : null}
              <span className="truncate text-sm">{nextPost.title}</span>
            </span>
          </Link>
        ) : (
          <Link href={`${base}/plan`} className="relative z-10 text-sm text-muted-foreground hover:text-foreground">
            {t("No post planned. Plan with AI →")}
          </Link>
        )}
      </div>

      {/* Counts: only non-zero */}
      {counts.due + counts.inReview + counts.ready + counts.scheduled + counts.ideas > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          <CountChip value={counts.due} label={t("due")} href={`${base}/plan`} urgent />
          <CountChip value={counts.inReview} label={t("in review")} href={`${base}/plan?status=in_review`} />
          <CountChip value={counts.ready} label={t("ready")} href={`${base}/plan?status=approved`} />
          <CountChip value={counts.scheduled} label={t("scheduled")} href={`${base}/plan?status=scheduled`} />
          <CountChip value={counts.ideas} label={t(counts.ideas === 1 ? "idea" : "ideas")} href={`${base}/plan?status=idea`} />
        </div>
      ) : null}

      {/* Month coverage */}
      <div className="flex flex-col gap-1.5 max-sm:hidden">
        <span className="flex justify-between text-xs text-muted-foreground">
          <span>{t("This month")}</span>
          <span>
            {month.hasTarget ? t("{planned} of {target} planned", { planned: month.planned, target: month.target }) : t("No monthly target yet")}
            {month.published ? ` · ${t("{count} published", { count: month.published })}` : ""}
          </span>
        </span>
        <div className="flex h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <span className="bg-foreground" style={{ width: pct(month.published) }} />
          <span className="bg-[#a3a09a]" style={{ width: pct(month.ready) }} />
          <span className="hatch bg-[#e3e1dc]" style={{ width: pct(month.inProgress) }} />
        </div>
      </div>

      {/* Consistency: last 8 weeks */}
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-1" role="img" aria-label={t("Posted in {count} of the last 8 weeks", { count: pulse.postedWeeks })}>
          {weeks.map((w) => (
            <Tooltip key={w.start}>
              <TooltipTrigger
                render={
                  <span
                    className={cn(
                      "relative z-10 h-3 flex-1 rounded-[3px] border",
                      w.count > 0 ? "border-foreground bg-foreground" : "hatch border-dashed",
                    )}
                  />
                }
              />
              <TooltipContent>
                {dayLabel(w.start, { day: "numeric", month: "short" })} – {dayLabel(w.end, { day: "numeric", month: "short" })}:{" "}
                {w.count ? t("{count} published", { count: w.count }) : t("nothing published")}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">
          {pulse.lastPublished
            ? t("Posted {count} of the last 8 weeks · last post {when}", { count: pulse.postedWeeks, when: daysAgo(pulse.lastPublished, today, t) })
            : t("Nothing published yet")}
        </span>
      </div>

      {/* Setup, only while incomplete */}
      {pulse.setup.next ? (
        <Link
          href={pulse.setup.next.href}
          className="relative z-10 -mx-1 mt-auto flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs hover:border-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none max-sm:min-h-11"
        >
          <span className="font-medium">{t("Setup {done} of {total}", { done: pulse.setup.done, total: pulse.setup.total })}</span>
          <span className="truncate text-muted-foreground">{t("Next: {step} →", { step: t(pulse.setup.next.label) })}</span>
        </Link>
      ) : null}
    </article>
  );
}
