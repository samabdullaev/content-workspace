import Link from "next/link";
import { AiMark } from "@/components/brand/logo";
import { BRAND_UTC_OFFSET_HOURS, brandToday } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { RailAccordion, type WeekDay, WeekDots } from "./rail-client";

const DAY_MS = 86_400_000;

function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function utcDay(iso: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}

function Failed() {
  return <p className="text-xs text-muted-foreground">Couldn&apos;t load this. Refresh to try again.</p>;
}

export async function Rail({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const supabase = await createClient();
  const today = brandToday();
  const weekEnd = addDays(today, 6);
  const monthStart = `${today.slice(0, 7)}-01`;
  const [y, m] = today.split("-").map(Number);
  const monthEnd = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const rangeStart = monthStart < today ? monthStart : today;
  const rangeEnd = monthEnd > weekEnd ? monthEnd : weekEnd;
  const offset = `+${String(BRAND_UTC_OFFSET_HOURS).padStart(2, "0")}:00`;
  const base = `/projects/${projectId}`;

  const [items, rubrics, campaigns, rules] = await Promise.all([
    supabase
      .from("content_items")
      .select("status, planned_for")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .neq("status", "archived")
      .gte("planned_for", rangeStart)
      .lte("planned_for", rangeEnd),
    supabase.from("rubrics").select("per_month").eq("project_id", projectId).eq("active", true),
    supabase
      .from("campaigns")
      .select("id, name, starts_at")
      .eq("project_id", projectId)
      .eq("status", "planned")
      .gte("starts_at", `${today}T00:00:00${offset}`)
      .order("starts_at")
      .limit(3),
    supabase
      .from("brand_rules")
      .select("id, text", { count: "exact" })
      .eq("project_id", projectId)
      .eq("status", "active")
      .eq("source", "edit")
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  // ── This week
  let week: React.ReactNode = <Failed />;
  let weekTitle = "This week";
  if (!items.error) {
    const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(today, i);
      const onDay = items.data.filter((it) => it.planned_for === iso);
      const out = onDay.filter((it) => it.status === "scheduled" || it.status === "published").length;
      return { iso, weekday: utcDay(iso, { weekday: "short" }), day: Number(iso.slice(8)), out, planned: onDay.length - out };
    });
    const empty = days.filter((d) => d.out + d.planned === 0).length;
    weekTitle = `This week · ${empty ? `${empty} of 7 days empty` : "every day planned"}`;
    week = (
      <div className="flex flex-col gap-2">
        <WeekDots days={days} />
        <Link href={`${base}/plan?view=calendar`} className="self-start text-xs text-muted-foreground no-underline! hover:text-foreground">
          Open calendar →
        </Link>
      </div>
    );
  }

  // ── This month (active rubrics only)
  const monthName = utcDay(today, { month: "long" });
  let month: React.ReactNode = <Failed />;
  if (!items.error && !rubrics.error) {
    const inMonth = items.data.filter((it) => it.planned_for! >= monthStart && it.planned_for! <= monthEnd);
    const published = inMonth.filter((it) => it.status === "published").length;
    const ready = inMonth.filter((it) => it.status === "approved" || it.status === "scheduled").length;
    const inProgress = inMonth.length - published - ready;
    const target = rubrics.data.reduce((sum, r) => sum + r.per_month, 0);
    const scale = Math.max(target, inMonth.length, 1);
    month = (
      <div className="flex flex-col gap-2">
        <p className="text-sm">
          {inMonth.length} of {target || "–"} planned · {published} published
        </p>
        {inMonth.length > 0 ? (
          <div className="flex h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <span className="bg-foreground" style={{ width: `${(published / scale) * 100}%` }} />
            <span className="bg-ring" style={{ width: `${(ready / scale) * 100}%` }} />
            <span className="hatch bg-border" style={{ width: `${(inProgress / scale) * 100}%` }} />
          </div>
        ) : null}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground [&_a]:no-underline! [&_a:hover]:text-foreground">
          <Link href={`${base}/plan?status=published`}>● {published} published</Link>
          <Link href={`${base}/plan?status=approved`}>◕ {ready} ready</Link>
          <span>▨ {inProgress} in progress</span>
        </div>
        {target === 0 ? (
          <Link href={`${base}/rubrics`} className="text-xs text-muted-foreground">
            Turn on a rubric to set a monthly target →
          </Link>
        ) : null}
      </div>
    );
  }

  // ── Coming up (planned campaigns only)
  let coming: React.ReactNode = <Failed />;
  if (!campaigns.error) {
    coming =
      campaigns.data.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No events planned. <Link href={`${base}/campaigns`}>Add one</Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {campaigns.data.map((c) => {
            const day = new Date(Date.parse(c.starts_at) + BRAND_UTC_OFFSET_HOURS * 3_600_000).toISOString().slice(0, 10);
            const inDays = Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
            return (
              <li key={c.id}>
                <Link
                  href={`${base}/campaigns`}
                  className="flex min-w-0 items-baseline gap-2 rounded-md px-1 py-1 text-sm no-underline! hover:bg-muted/60"
                >
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{utcDay(day, { day: "numeric", month: "short" })}</span>
                  <span className="min-w-0 truncate">{c.name}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">{inDays === 0 ? "today" : `in ${inDays}d`}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      );
  }

  // ── Learned recently
  let learned: React.ReactNode = <Failed />;
  if (!rules.error) {
    const last = rules.data[0];
    const more = Math.max((rules.count ?? 0) - 1, 0);
    learned = last ? (
      <div className="flex items-start gap-2 text-sm">
        <AiMark className="mt-0.5 size-5 rounded-md" />
        <p className="min-w-0 leading-snug">
          {last.text}
          {more ? (
            <Link href={`${base}/brain`} className="ml-1 text-xs text-muted-foreground">
              +{more} more on Brand brain
            </Link>
          ) : null}
        </p>
      </div>
    ) : (
      <p className="text-xs text-muted-foreground">Edit a draft and save it. Postbrain turns your changes into rules.</p>
    );
  }

  return (
    <RailAccordion
      sections={[
        { value: "week", title: weekTitle, content: week },
        { value: "month", title: monthName, content: month },
        { value: "coming", title: "Coming up", content: coming },
        { value: "learned", title: "Learned recently", content: learned },
      ]}
    />
  );
}
