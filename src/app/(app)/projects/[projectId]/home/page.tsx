import Link from "next/link";
import { Suspense } from "react";
import { PageBody } from "@/components/app/page-header";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { itemReason } from "@/lib/item-reason";
import { RUBRIC_COLOR_STYLES, STATUS_STYLES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { ApproveButton } from "./approve-button";

const DAY_MS = 86_400_000;

// Tashkent time for now; a per-brand timezone setting comes later.
function localNow() {
  return new Date(Date.now() + 5 * 3_600_000);
}

function uzGreeting(hour: number) {
  if (hour < 5) return "Xayrli tun";
  if (hour < 12) return "Xayrli tong";
  if (hour < 18) return "Xayrli kun";
  return "Xayrli kech";
}

function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function dayLabel(iso: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}

function verb(status: string) {
  switch (status) {
    case "idea":
      return "Write drafts";
    case "drafting":
      return "Finish";
    case "in_review":
      return "Review";
    case "approved":
      return "Publish";
    default:
      return "Open";
  }
}

function Chip({ label, value, href, tone }: { label: string; value: number; href: string; tone?: "brand" }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-sm transition hover:border-foreground/25",
        tone === "brand" && value > 0 && "border-[#ffd3bf] bg-[#fff4ee]",
      )}
    >
      <span className={cn("font-heading font-semibold", tone === "brand" && value > 0 && "text-brand-ink")}>{value}</span>
      <span className="text-muted-foreground">{label}</span>
    </Link>
  );
}

async function Home({ params }: Pick<PageProps<"/projects/[projectId]/home">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const now = localNow();
  const today = now.toISOString().slice(0, 10);
  const monthPrefix = today.slice(0, 7);

  const [profile, brand, rubrics, channels, items, rules, campaigns] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", claims?.claims.sub ?? "").single(),
    supabase.from("brand_profiles").select("onboarding_path").eq("project_id", projectId).single(),
    supabase.from("rubrics").select("id, name, color, per_month").eq("project_id", projectId),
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
      .select("id, text, created_at")
      .eq("project_id", projectId)
      .eq("status", "active")
      .eq("source", "edit")
      .order("created_at", { ascending: false })
      .limit(3),
    supabase.from("campaigns").select("id, name, starts_at").eq("project_id", projectId).gte("starts_at", today).order("starts_at").limit(3),
  ]);
  for (const res of [profile, brand, rubrics, channels, items, rules, campaigns]) if (res.error) throw new Error(res.error.message);

  const base = `/projects/${projectId}`;
  const all = items.data!;
  const rubricMap = new Map(rubrics.data!.map((r) => [r.id, r]));
  const open = all.filter((i) => i.status !== "published" && i.status !== "archived");
  const dueToday = open.filter((i) => i.planned_for && i.planned_for <= today);
  const waiting = all.filter((i) => i.status === "in_review");
  const scheduled = all.filter((i) => i.status === "scheduled");
  const ideas = all.filter((i) => i.status === "idea");
  const queue = (dueToday.length ? dueToday : open.filter((i) => i.planned_for)).slice(0, 5);

  const monthItems = all.filter((i) => i.planned_for?.startsWith(monthPrefix));
  const monthTarget = Math.max(rubrics.data!.reduce((sum, r) => sum + r.per_month, 0), monthItems.length, 1);
  const published = monthItems.filter((i) => i.status === "published").length;
  const ready = monthItems.filter((i) => ["approved", "scheduled"].includes(i.status)).length;
  const inProgress = monthItems.length - published - ready;

  const week = Array.from({ length: 7 }, (_, d) => {
    const iso = addDays(today, d);
    return { iso, items: all.filter((i) => i.planned_for === iso) };
  });

  const telegramConnected = channels.data!.some((c) => c.platform === "telegram" && c.external_id);
  const steps = [
    { done: Boolean(brand.data!.onboarding_path), label: "Teach Postbrain your brand", href: `${base}/brain` },
    { done: channels.data!.length > 0, label: "Add your channels", href: `${base}/channels` },
    { done: rubrics.data!.length > 0, label: "Set up your rubrics", href: `${base}/rubrics` },
    { done: all.length > 0, label: "Plan your month", href: `${base}/plan` },
    { done: telegramConnected, label: "Connect Telegram to publish", href: `${base}/channels` },
    { done: all.some((i) => i.status === "published"), label: "Publish your first post", href: `${base}/plan` },
  ];
  const nextStep = steps.find((s) => !s.done);
  const firstName = profile.data!.full_name?.split(" ")[0] ?? "there";
  const emptyDays = week.filter((d) => d.items.length === 0).length;
  const summary = [
    dueToday.length ? `${dueToday.length} post${dueToday.length === 1 ? "" : "s"} need you today` : "Nothing due today",
    waiting.length ? `${waiting.length} waiting for review` : null,
    emptyDays ? `${emptyDays} empty day${emptyDays === 1 ? "" : "s"} this week` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const startHref = queue[0] ? `${base}/items/${queue[0].id}` : `${base}/plan`;

  return (
    <>
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</p>
            <h1 className="mt-1 font-heading text-[32px] leading-tight font-semibold tracking-tight">
              {uzGreeting(now.getUTCHours())}, {firstName}
            </h1>
            <p className="mt-1 text-muted-foreground">{summary}.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href={`${base}/plan`} />}>
              <AiMark className="size-5" /> Plan with AI
            </Button>
            <Button nativeButton={false} render={<Link href={startHref} />}>
              Start today{dueToday.length ? ` (${dueToday.length})` : ""}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip label="due today" value={dueToday.length} href={`${base}/plan`} tone="brand" />
          <Chip label="waiting for review" value={waiting.length} href={`${base}/plan`} />
          <Chip label="scheduled" value={scheduled.length} href={`${base}/plan`} />
          <Chip label="ideas" value={ideas.length} href={`${base}/plan`} />
        </div>
      </header>

      {nextStep ? (
        <Link
          href={nextStep.href}
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed bg-card/70 px-4 py-3 text-sm hover:border-foreground/25"
        >
          <span className="font-semibold">Set up Postbrain</span>
          <span className="text-muted-foreground">
            {steps.filter((s) => s.done).length} of {steps.length} done
          </span>
          <span className="flex gap-1" aria-hidden="true">
            {steps.map((s) => (
              <span key={s.label} className={cn("h-1.5 w-6 rounded-full", s.done ? "bg-brand" : "bg-muted")} />
            ))}
          </span>
          <span className="ml-auto font-medium">Next: {nextStep.label} →</span>
        </Link>
      ) : null}

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <section className="rounded-2xl border bg-card p-5 xl:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-heading text-base font-semibold">{dueToday.length ? "Today's queue" : "Up next"}</h2>
            <Link href={`${base}/plan`} className="text-sm text-muted-foreground hover:text-foreground">
              Open plan →
            </Link>
          </div>
          {queue.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Nothing planned yet. Plan your month to fill this.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {queue.map((item) => {
                const rubric = item.rubric_id ? rubricMap.get(item.rubric_id) : undefined;
                const status = STATUS_STYLES[item.status];
                const overdue = item.planned_for && item.planned_for < today;
                return (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className={cn("w-20 shrink-0 text-sm", overdue ? "font-medium text-brand-ink" : "text-muted-foreground")}>
                      {item.planned_for === today ? "Today" : item.planned_for ? dayLabel(item.planned_for, { day: "numeric", month: "short" }) : ""}
                    </span>
                    <Link href={`${base}/items/${item.id}`} className="flex min-w-0 flex-1 flex-col hover:opacity-80">
                      <span className="flex items-center gap-2">
                        {rubric ? (
                          <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase", RUBRIC_COLOR_STYLES[rubric.color].className)}>
                            {rubric.name}
                          </span>
                        ) : null}
                        <span className="truncate text-sm font-medium">{item.title}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">{itemReason(item)}</span>
                    </Link>
                    <span className={cn("rounded-full px-2 py-0.5 text-xs", status.className)}>
                      {status.symbol} {status.label}
                    </span>
                    <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`${base}/items/${item.id}`} />}>
                      {verb(item.status)}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 flex items-center justify-between font-heading text-base font-semibold">
            Waiting for review <span className="rounded-full bg-muted px-2 text-xs font-medium">{waiting.length}</span>
          </h2>
          {waiting.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing to review. Posts you send for review land here.</p>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="rounded-xl bg-background p-3">
                <div className="text-sm font-semibold">{waiting[0].title}</div>
                <div className="mt-3 flex gap-2">
                  <ApproveButton projectId={projectId} itemId={waiting[0].id} />
                  <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`${base}/items/${waiting[0].id}`} />}>
                    Review
                  </Button>
                </div>
              </div>
              {waiting.length > 1 ? <p className="text-xs text-muted-foreground">+{waiting.length - 1} more in the plan</p> : null}
            </div>
          )}
        </section>

        <section className="rounded-2xl border bg-card p-5 xl:col-span-2">
          <h2 className="mb-3 font-heading text-base font-semibold">This week</h2>
          <div className="grid grid-cols-7 gap-2">
            {week.map((day, i) => (
              <Link
                key={day.iso}
                href={`${base}/plan`}
                className={cn(
                  "flex min-h-24 flex-col gap-1.5 rounded-xl border p-2",
                  day.items.length === 0 ? "hatch border-dashed" : "bg-background",
                  i === 0 && "border-brand",
                )}
              >
                <span className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{dayLabel(day.iso, { weekday: "short" })}</span>
                  <span className={cn("flex size-6 items-center justify-center rounded-full font-semibold", i === 0 && "bg-brand text-white")}>
                    {Number(day.iso.slice(8))}
                  </span>
                </span>
                {day.items.slice(0, 3).map((item) => {
                  const rubric = item.rubric_id ? rubricMap.get(item.rubric_id) : undefined;
                  return (
                    <span
                      key={item.id}
                      title={item.title}
                      className={cn("truncate rounded-md px-1.5 py-0.5 text-[11px]", rubric ? RUBRIC_COLOR_STYLES[rubric.color].className : "bg-muted")}
                    >
                      {item.title}
                    </span>
                  );
                })}
                {day.items.length === 0 ? <span className="mt-auto text-[11px] text-muted-foreground">+ fill</span> : null}
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <h2 className="font-heading text-base font-semibold">This month</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {monthItems.length} of {monthTarget} planned · {published} published
          </p>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <span className="bg-foreground" style={{ width: `${(published / monthTarget) * 100}%` }} />
            <span className="bg-[#a3a09a]" style={{ width: `${(ready / monthTarget) * 100}%` }} />
            <span className="hatch bg-[#f1f0ed]" style={{ width: `${(inProgress / monthTarget) * 100}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>■ Published</span>
            <span className="text-[#a3a09a]">■ Ready</span>
            <span>▨ In progress</span>
          </div>
        </section>

        <section className="rounded-2xl border border-[#ffd3bf] bg-[#fff4ee] p-5 xl:col-span-2">
          <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
            <AiMark className="size-6" /> Learned from your edits
          </h2>
          {rules.data!.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Edit a draft and save it. Postbrain turns your changes into rules for next time.</p>
          ) : (
            <ul className="mt-3 grid gap-2 md:grid-cols-3">
              {rules.data!.map((r) => (
                <li key={r.id} className="rounded-xl bg-white/80 px-3 py-2.5 text-sm leading-relaxed">
                  {r.text}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-3 font-heading text-base font-semibold">Coming up</h2>
          {campaigns.data!.length === 0 ? (
            <p className="text-sm text-muted-foreground">No events yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {campaigns.data!.map((c) => (
                <li key={c.id}>
                  <Link href={`${base}/campaigns`} className="flex items-center gap-3 rounded-xl bg-background px-3 py-2 text-sm hover:bg-muted">
                    <span className="flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-foreground text-white">
                      <span className="text-[9px] uppercase">{dayLabel(c.starts_at.slice(0, 10), { month: "short" })}</span>
                      <span className="text-sm leading-none font-semibold">{Number(c.starts_at.slice(8, 10))}</span>
                    </span>
                    <span className="truncate font-medium">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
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
