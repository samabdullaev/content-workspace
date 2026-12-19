import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { GOAL_LABELS, INDUSTRY_LABELS, REFERRAL_LABELS, ROLE_LABELS } from "@/lib/profile-options";
import { createClient } from "@/lib/supabase/server";
import { isAdminUser, loadTraction, type Traction } from "./data";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const UNANSWERED = "Not answered";

function label(labels: Record<string, string>, key: string) {
  return key === "unanswered" ? UNANSWERED : (labels[key] ?? key);
}

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-3xl font-semibold tabular-nums">{value.toLocaleString("en-GB")}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="mb-3 font-heading text-base font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No data yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.label} className="grid grid-cols-[minmax(0,10rem)_1fr_3rem] items-center gap-3 text-sm">
              <span className="truncate" title={r.label}>
                {r.label}
              </span>
              <span className="h-2 rounded-full bg-muted">
                <span className="block h-2 rounded-full bg-foreground" style={{ width: `${(r.count / max) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">{r.count}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function breakdown(counts: Record<string, number>, labels: Record<string, string>) {
  return Object.entries(counts)
    .map(([key, count]) => ({ label: label(labels, key), count }))
    .sort((a, b) => b.count - a.count);
}

function TractionView({ t }: { t: Traction }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr))]">
        <Stat label="Sign-ups" value={t.signups} hint={`${t.onboarded} answered or skipped “Tell us about you”`} />
        <Stat label="Brands created" value={t.brands} hint={`${t.users_with_brand} users own a brand`} />
        <Stat label="Posts published" value={t.posts_published} />
        <Stat label="AI actions used" value={t.ai_actions} />
      </div>
      <Bars title="Sign-ups per day (Tashkent time)" rows={t.signups_by_day.map((d) => ({ label: d.day, count: d.count }))} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Bars title="How they found Postbrain" rows={breakdown(t.by_referral, REFERRAL_LABELS)} />
        <Bars title="Role" rows={breakdown(t.by_role, ROLE_LABELS)} />
        <Bars title="Main goal" rows={breakdown(t.by_goal, GOAL_LABELS)} />
        <Bars title="Brand industry" rows={breakdown(t.by_industry, INDUSTRY_LABELS)} />
      </div>
    </div>
  );
}

// Founder-only: user ids in ADMIN_USER_IDS. Everyone else gets a 404, so the page's existence isn't revealed.
async function Admin() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!isAdminUser(claims?.claims.sub)) notFound();
  const traction = await loadTraction();
  return (
    <>
      <header>
        <h1 className="font-heading text-[28px] font-semibold tracking-tight">Traction</h1>
        <p className="text-muted-foreground">Live counts from the production database. Aggregates only, no personal data.</p>
      </header>
      <TractionView t={traction} />
    </>
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-5 p-4 sm:p-7">
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Admin />
      </Suspense>
    </main>
  );
}
