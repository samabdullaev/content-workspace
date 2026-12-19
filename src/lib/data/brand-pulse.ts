import "server-only";
import { toMeter } from "@/lib/credits";
import { loadMyPlan } from "@/lib/data/credits";
import { redirect } from "next/navigation";
import { cache } from "react";
import { BRAND_UTC_OFFSET_HOURS, brandNow } from "@/lib/dates";
import { itemReason } from "@/lib/item-reason";
import type { T } from "@/lib/i18n/translate";
import { setupChecks } from "@/lib/setup-checks";
import { firstPublishedPerIdea } from "@/lib/streak";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

// One place that answers "how is each brand doing?" for All brands (and, later, a brand's Home).
// Every number here comes from rows the user can read under RLS; nothing is invented client-side.

type Enums = Database["public"]["Enums"];
type ItemStatus = Enums["item_status"];
export type MemberRole = Enums["member_role"];

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const WEEKS = 8;

export function addDays(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Calendar date (YYYY-MM-DD) of a timestamp in brand time. */
export function brandDate(timestamp: string) {
  return new Date(Date.parse(timestamp) + BRAND_UTC_OFFSET_HOURS * HOUR_MS).toISOString().slice(0, 10);
}

/** "10:00" for a timestamp in brand time. */
export function brandTime(timestamp: string) {
  return new Date(Date.parse(timestamp) + BRAND_UTC_OFFSET_HOURS * HOUR_MS).toISOString().slice(11, 16);
}

export function dayLabel(iso: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}

/** The one action a post needs next, as a button label. */
export function itemVerb(status: ItemStatus) {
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

export function canCreatePosts(role: MemberRole) {
  // Mirrors public.can_edit_project(): reviewers can only approve or send back.
  return role === "owner" || role === "editor";
}

// ---------------------------------------------------------------------------
// Workspace: brands + the user's role in each + active rubrics (cheap, feeds the shell and capture).
// ---------------------------------------------------------------------------

export const loadWorkspace = cache(async () => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login?next=/projects");

  const [projects, members, profile, rubrics, plan] = await Promise.all([
    supabase.from("projects").select("id, name, type").order("created_at", { ascending: true }),
    supabase.from("project_members").select("project_id, role").eq("user_id", userId),
    supabase.from("profiles").select("full_name").eq("id", userId).single(),
    supabase.from("rubrics").select("id, project_id, name, color, per_month, active").order("created_at", { ascending: true }),
    loadMyPlan(supabase),
  ]);
  for (const res of [projects, members, profile, rubrics]) if (res.error) throw new Error(res.error.message);

  const roles = new Map(members.data!.map((m) => [m.project_id, m.role]));
  const brands = projects.data!.map((p, index) => ({
    ...p,
    index,
    // No membership row means we can't prove edit rights: treat as the least-privileged role.
    role: roles.get(p.id) ?? ("reviewer" as MemberRole),
  }));

  return {
    userId,
    // credits: the sidebar meter (my_plan()).
    user: { name: profile.data!.full_name ?? "You", email: (claims?.claims.email as string | undefined) ?? "", credits: toMeter(plan) },
    brands,
    rubrics: rubrics.data!,
  };
});

export type Workspace = Awaited<ReturnType<typeof loadWorkspace>>;
export type WorkspaceBrand = Workspace["brands"][number];

// ---------------------------------------------------------------------------
// Pulse: per-brand status computed from content_items, channels and brand_profiles.
// ---------------------------------------------------------------------------

export type PulseRubric = { name: string; color: Enums["rubric_color"] };

export type NeedsYouRow = {
  id: string;
  projectId: string;
  title: string;
  status: ItemStatus;
  plannedFor: string | null;
  overdue: boolean;
  dueToday: boolean;
  reason: string;
  verb: string;
  rubric: PulseRubric | null;
};

export type BrandPulse = {
  brand: WorkspaceBrand;
  needsYou: NeedsYouRow[];
  counts: { due: number; inReview: number; ready: number; scheduled: number; ideas: number };
  nextPost: { id: string; title: string; date: string; time: string | null; status: ItemStatus; rubric: PulseRubric | null } | null;
  month: { planned: number; target: number; published: number; ready: number; inProgress: number; hasTarget: boolean };
  weeks: { start: string; end: string; count: number }[];
  postedWeeks: number;
  lastPublished: string | null;
  setup: { done: number; total: number; next: { label: string; href: string } | null };
};

// Overdue first, then due today, then waiting for review, then ready to publish.
function needsYouRank(row: NeedsYouRow) {
  if (row.overdue) return 0;
  if (row.dueToday) return 1;
  if (row.status === "in_review") return 2;
  if (row.status === "approved") return 3;
  return 4;
}

export const loadBrandPulse = cache(async () => {
  const workspace = await loadWorkspace();
  const supabase = await createClient();
  const today = brandNow().toISOString().slice(0, 10);
  const monthPrefix = today.slice(0, 7);

  const [open, history, profiles, waitingRules, autopilot, planned, versions] = await Promise.all([
    supabase
      .from("content_items")
      .select("id, project_id, title, status, planned_for, rubric_id, raw_input, scheduled_at, draft_options(chosen)")
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .not("status", "in", "(published,archived)")
      .order("planned_for", { ascending: true, nullsFirst: false }),
    // Closed posts: only the columns needed for the month bar, consistency strip and setup steps.
    supabase
      .from("content_items")
      .select("id, project_id, status, planned_for, published_at")
      .eq("is_suggestion", false)
      .is("parent_id", null)
      .in("status", ["published", "archived"]),
    supabase.from("brand_profiles").select("project_id, onboarding_path"),
    // The rest of the setup facts (src/lib/setup-checks.ts), batched for every brand at once.
    supabase.from("brand_rules").select("project_id").eq("source", "onboarding").eq("status", "proposed"),
    supabase.from("brand_autopilot").select("project_id, last_run_at"),
    supabase.from("projects").select("id, month_planned_at"),
    // Every published version (per-channel children too): an idea went out once any version did.
    supabase.from("content_items").select("id, parent_id, project_id, published_at").eq("is_suggestion", false).eq("status", "published"),
  ]);
  for (const res of [open, history, profiles, waitingRules, autopilot, planned, versions]) if (res.error) throw new Error(res.error.message);

  const rubricMap = new Map(workspace.rubrics.map((r) => [r.id, r]));
  const rubricOf = (id: string | null): PulseRubric | null => {
    const r = id ? rubricMap.get(id) : undefined;
    return r ? { name: r.name, color: r.color } : null;
  };

  const thisMonday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const weekStarts = Array.from({ length: WEEKS }, (_, i) => addDays(thisMonday, -7 * (WEEKS - 1 - i)));

  const pulses: BrandPulse[] = workspace.brands.map((brand) => {
    const base = `/projects/${brand.id}`;
    const openItems = open.data!.filter((i) => i.project_id === brand.id);
    const closed = history.data!.filter((i) => i.project_id === brand.id);
    const brandRubrics = workspace.rubrics.filter((r) => r.project_id === brand.id);
    const profile = profiles.data!.find((p) => p.project_id === brand.id);

    // Needs you: dated work that is due, plus anything waiting on a decision.
    // Scheduled posts go out on their own, so they never need you.
    const needsYou = openItems
      .filter(
        (i) =>
          i.status !== "scheduled" &&
          ((i.planned_for !== null && i.planned_for <= today) || i.status === "in_review" || i.status === "approved"),
      )
      .map<NeedsYouRow>((i) => ({
        id: i.id,
        projectId: brand.id,
        title: i.title,
        status: i.status,
        plannedFor: i.planned_for,
        overdue: i.planned_for !== null && i.planned_for < today,
        dueToday: i.planned_for === today,
        reason: itemReason(i),
        verb: itemVerb(i.status),
        rubric: rubricOf(i.rubric_id),
      }))
      .sort((a, b) => needsYouRank(a) - needsYouRank(b) || (a.plannedFor ?? "9").localeCompare(b.plannedFor ?? "9"));

    // Next post: the earliest open post on or after today (scheduled time wins over the planned date).
    const upcoming = openItems
      .map((i) => ({ item: i, date: i.status === "scheduled" && i.scheduled_at ? brandDate(i.scheduled_at) : i.planned_for }))
      .filter((x): x is { item: (typeof openItems)[number]; date: string } => x.date !== null && x.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || (a.item.scheduled_at ?? "").localeCompare(b.item.scheduled_at ?? ""));
    const next = upcoming[0];

    // Month coverage. Target = active rubrics only (inactive rubrics don't plan posts); archived posts aren't "planned".
    const monthItems = [...openItems, ...closed].filter((i) => i.status !== "archived" && i.planned_for?.startsWith(monthPrefix));
    const rubricTarget = brandRubrics.filter((r) => r.active).reduce((sum, r) => sum + r.per_month, 0);
    const monthPublished = monthItems.filter((i) => i.status === "published").length;
    const monthReady = monthItems.filter((i) => i.status === "approved" || i.status === "scheduled").length;

    // Consistency: did anything go out in each of the last 8 brand-time weeks (Mon–Sun)?
    const publishedDates = firstPublishedPerIdea(versions.data!.filter((v) => v.project_id === brand.id)).map(brandDate);
    const weeks = weekStarts.map((start) => {
      const end = addDays(start, 6);
      return { start, end, count: publishedDates.filter((d) => d >= start && d <= end).length };
    });
    const lastPublished = publishedDates.sort().at(-1) ?? null;

    // Same definition as the sidebar, the Calendar card and /start, so the counts never disagree.
    const posts = [...openItems, ...closed];
    const steps = setupChecks({
      brainBuilt: Boolean(profile?.onboarding_path),
      onboardingRulesWaiting: waitingRules.data!.filter((r) => r.project_id === brand.id).length,
      pillars: brandRubrics.filter((r) => r.active).length,
      reviewed: posts.filter((i) => ["in_review", "approved", "scheduled", "published"].includes(i.status)).length,
      approved: posts.filter((i) => ["approved", "scheduled", "published"].includes(i.status)).length,
      monthPlanned: Boolean(planned.data!.find((p) => p.id === brand.id)?.month_planned_at),
      autopilotHasRun: Boolean(autopilot.data!.find((a) => a.project_id === brand.id)?.last_run_at),
    }).map((c) => ({ ...c, href: `${base}/start` }));
    const nextStep = steps.find((s) => !s.done);

    return {
      brand,
      needsYou,
      counts: {
        due: needsYou.filter((r) => r.overdue || r.dueToday).length,
        inReview: openItems.filter((i) => i.status === "in_review").length,
        ready: openItems.filter((i) => i.status === "approved").length,
        scheduled: openItems.filter((i) => i.status === "scheduled").length,
        ideas: openItems.filter((i) => i.status === "idea").length,
      },
      nextPost: next
        ? {
            id: next.item.id,
            title: next.item.title,
            date: next.date,
            time: next.item.status === "scheduled" && next.item.scheduled_at ? brandTime(next.item.scheduled_at) : null,
            status: next.item.status,
            rubric: rubricOf(next.item.rubric_id),
          }
        : null,
      month: {
        planned: monthItems.length,
        target: Math.max(rubricTarget, monthItems.length, 1),
        published: monthPublished,
        ready: monthReady,
        inProgress: monthItems.length - monthPublished - monthReady,
        hasTarget: rubricTarget > 0 || monthItems.length > 0,
      },
      weeks,
      postedWeeks: weeks.filter((w) => w.count > 0).length,
      lastPublished,
      setup: { done: steps.filter((s) => s.done).length, total: steps.length, next: nextStep ? { label: nextStep.label, href: nextStep.href } : null },
    };
  });

  return { today, pulses };
});

/** "3 posts need you today in 2 brands · 1 waiting for review" */
export function summaryLine(pulses: BrandPulse[], today: string, t: T) {
  const due = pulses.reduce((n, p) => n + p.counts.due, 0);
  const dueBrands = pulses.filter((p) => p.counts.due > 0).length;
  const review = pulses.reduce((n, p) => n + p.counts.inReview, 0);
  const ready = pulses.reduce((n, p) => n + p.counts.ready, 0);

  const dueKey =
    pulses.length <= 1
      ? due === 1
        ? "{count} post needs you today"
        : "{count} posts need you today"
      : dueBrands === 1
        ? due === 1
          ? "{count} post needs you today in 1 brand"
          : "{count} posts need you today in 1 brand"
        : "{count} posts need you today in {brands} brands";
  const parts = [
    due ? t(dueKey, { count: due, brands: dueBrands }) : null,
    review ? t("{count} waiting for review", { count: review }) : null,
    ready ? t("{count} ready to publish", { count: ready }) : null,
  ].filter(Boolean);
  if (parts.length) return parts.join(" · ");

  const next = pulses
    .flatMap((p) => (p.nextPost ? [{ ...p.nextPost, brand: p.brand.name }] : []))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!next) return t("All clear today.");
  const when = next.date === today ? t("today") : dayLabel(next.date, { weekday: "short", day: "numeric", month: "short" });
  return t("All clear today. Next post: {when} for {brand}.", { when, brand: next.brand });
}
