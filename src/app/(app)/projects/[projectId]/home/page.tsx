import Link from "next/link";
import { Suspense } from "react";
import { PageBody } from "@/components/app/page-header";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { itemReason } from "@/lib/item-reason";
import { cn } from "@/lib/utils";

function greeting(hour: number) {
  if (hour < 5) return "Working late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatDay(iso: string | null) {
  if (!iso) return "No date";
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

function Stat({ label, value, href, hint }: { label: string; value: number; href: string; hint: string }) {
  return (
    <Link href={href} className="flex flex-col gap-3 rounded-2xl border bg-card p-4 transition hover:border-foreground/20 hover:shadow-sm">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="font-heading text-3xl font-semibold">{value}</span>
      <span className="text-xs text-muted-foreground">{hint} →</span>
    </Link>
  );
}

async function Home({ params }: Pick<PageProps<"/projects/[projectId]/home">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = `${today.slice(0, 7)}-01`;

  const [profile, brand, rubrics, channels, items, rules, campaigns] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", claims?.claims.sub ?? "").single(),
    supabase.from("brand_profiles").select("onboarding_path").eq("project_id", projectId).single(),
    supabase.from("rubrics").select("id, name, color").eq("project_id", projectId),
    supabase.from("channels").select("id, external_id, platform").eq("project_id", projectId),
    supabase
      .from("content_items")
      .select("id, title, status, planned_for, rubric_id, published_at, raw_input, scheduled_at, draft_options(chosen)")
      .eq("project_id", projectId)
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .order("planned_for", { ascending: true, nullsFirst: false }),
    supabase
      .from("brand_rules")
      .select("id, kind, text")
      .eq("project_id", projectId)
      .eq("status", "active")
      .eq("source", "edit")
      .order("created_at", { ascending: false })
      .limit(3),
    supabase.from("campaigns").select("id, name, starts_at").eq("project_id", projectId).gte("starts_at", today).order("starts_at").limit(2),
  ]);
  for (const res of [profile, brand, rubrics, channels, items, rules, campaigns]) if (res.error) throw new Error(res.error.message);

  const base = `/projects/${projectId}`;
  const all = items.data!;
  const rubricMap = new Map(rubrics.data!.map((r) => [r.id, r]));
  const thisMonth = all.filter((i) => i.planned_for && i.planned_for >= monthStart && i.planned_for.slice(0, 7) === today.slice(0, 7));
  const waiting = all.filter((i) => i.status === "in_review" || i.status === "approved");
  const scheduled = all.filter((i) => i.status === "scheduled");
  const published = all.filter((i) => i.status === "published" && (i.published_at ?? "") >= monthStart);
  const upNext = all.filter((i) => i.status !== "published" && i.status !== "archived" && (i.planned_for ?? "") >= today).slice(0, 5);

  const telegramConnected = channels.data!.some((c) => c.platform === "telegram" && c.external_id);
  const steps = [
    { done: Boolean(brand.data!.onboarding_path), label: "Teach Postbrain your brand", href: `${base}/brain` },
    { done: channels.data!.length > 0, label: "Add your channels", href: `${base}/channels` },
    { done: rubrics.data!.length > 0, label: "Set up your rubrics", href: `${base}/rubrics` },
    { done: all.length > 0, label: "Plan your month", href: `${base}/plan` },
    { done: telegramConnected, label: "Connect Telegram to publish", href: `${base}/channels` },
    { done: all.some((i) => i.status === "published"), label: "Publish your first post", href: `${base}/plan` },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const nextStep = steps.find((s) => !s.done);
  const firstName = profile.data!.full_name?.split(" ")[0] ?? "there";
  const weekEnd = new Date(Date.parse(`${today}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
  const thisWeek = all.filter((i) => i.planned_for && i.planned_for >= today && i.planned_for <= weekEnd && i.status !== "published").length;
  const nextEvent = campaigns.data![0];
  const daysToEvent = nextEvent ? Math.round((Date.parse(nextEvent.starts_at.slice(0, 10)) - Date.parse(today)) / 86_400_000) : null;
  const glance = [
    `${thisWeek} post${thisWeek === 1 ? "" : "s"} due this week`,
    waiting.length ? `${waiting.length} waiting for you` : "nothing waiting for you",
    nextEvent && daysToEvent !== null ? (daysToEvent === 0 ? `${nextEvent.name} is today` : `next event in ${daysToEvent} day${daysToEvent === 1 ? "" : "s"}`) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {greeting((new Date().getUTCHours() + 5) % 24)}, {firstName}
        </h1>
        <p className="mt-1 text-muted-foreground">{glance}</p>
      </div>

      {nextStep ? (
        <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <AiMark />
            <div>
              <div className="font-semibold">Getting started</div>
              <div className="text-sm text-muted-foreground">
                {doneCount} of {steps.length} done · next: {nextStep.label.charAt(0).toLowerCase() + nextStep.label.slice(1)}
              </div>
            </div>
          </div>
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {steps.map((s) => (
              <span key={s.label} className={cn("h-1.5 flex-1 rounded-full", s.done ? "bg-brand" : "bg-muted")} />
            ))}
          </div>
          <Button nativeButton={false} render={<Link href={nextStep.href} />}>
            {nextStep.label}
          </Button>
        </section>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Planned this month" value={thisMonth.length} href={`${base}/plan`} hint="Open plan" />
        <Stat label="Waiting for your OK" value={waiting.length} href={`${base}/plan`} hint="Review" />
        <Stat label="Scheduled" value={scheduled.length} href={`${base}/plan`} hint="Queue" />
        <Stat label="Published this month" value={published.length} href={`${base}/plan`} hint="History" />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-2xl border bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-base font-semibold">Up next</h2>
            <Link href={`${base}/plan`} className="text-sm text-muted-foreground hover:text-foreground">
              All posts →
            </Link>
          </div>
          {upNext.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Nothing coming up. Plan your month to fill this.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {upNext.map((item) => {
                const rubric = item.rubric_id ? rubricMap.get(item.rubric_id) : undefined;
                const status = STATUS_STYLES[item.status];
                return (
                  <li key={item.id}>
                    <Link href={`${base}/items/${item.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:opacity-80">
                      <span className="w-24 shrink-0 text-sm text-muted-foreground">{formatDay(item.planned_for)}</span>
                      {rubric ? (
                        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase", RUBRIC_COLOR_STYLES[rubric.color].className)}>
                          {rubric.name}
                        </span>
                      ) : null}
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-medium">{item.title}</span>
                        <span className="text-xs text-muted-foreground">{itemReason(item)}</span>
                      </span>
                      <span className={cn("rounded-full px-2 py-0.5 text-xs", status.className)}>
                        {status.symbol} {status.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="mb-3 font-heading text-base font-semibold">Waiting for your OK</h2>
            {waiting.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing to review.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {waiting.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <Link href={`${base}/items/${item.id}`} className="block truncate rounded-xl bg-background px-3 py-2 text-sm hover:bg-muted">
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {campaigns.data!.length > 0 ? (
            <section className="rounded-2xl border bg-card p-5">
              <h2 className="mb-3 font-heading text-base font-semibold">Coming up</h2>
              <ul className="flex flex-col gap-2">
                {campaigns.data!.map((c) => (
                  <li key={c.id}>
                    <Link href={`${base}/campaigns`} className="flex items-center gap-3 rounded-xl bg-background px-3 py-2 text-sm hover:bg-muted">
                      <span className="rounded-lg bg-foreground px-2 py-1 text-xs font-semibold text-white">{formatDay(c.starts_at.slice(0, 10))}</span>
                      <span className="truncate font-medium">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="rounded-2xl border border-[#ffd3bf] bg-[#fff4ee] p-5">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
              <AiMark className="size-6" /> Learned from your edits
            </h2>
            {rules.data!.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Edit a draft and save it. Postbrain turns your changes into rules.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {rules.data!.map((r) => (
                  <li key={r.id} className="rounded-xl bg-white/70 px-3 py-2">
                    {r.text}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

export default function HomePage({ params }: PageProps<"/projects/[projectId]/home">) {
  return (
    <PageBody>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Home params={params} />
      </Suspense>
    </PageBody>
  );
}
