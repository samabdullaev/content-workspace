import { Suspense } from "react";
import { AppSidebar } from "@/components/app/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { brandNow } from "@/lib/dates";
import { loadBrandPulse, loadWorkspace, summaryLine } from "@/lib/data/brand-pulse";
import { BrandCard } from "./brand-card";
import { BrandShortcuts } from "./brand-shortcuts";
import { CreateBrandForm } from "./create-project-form";
import { AddBrandCard, NewBrandButton, NewBrandDialogProvider } from "./new-brand-dialog";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { getLocale, getT } from "@/lib/i18n/server";
import { makeT, type T } from "@/lib/i18n/translate";
import { dateLocale } from "@/lib/i18n/config";

export default function AllBrandsPage() {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AllBrands />
    </Suspense>
  );
}

async function AllBrands() {
  const [workspace, locale] = await Promise.all([loadWorkspace(), getLocale()]);
  const { brands, user } = workspace;
  const t = makeT(locale);
  const now = brandNow();

  return (
    <I18nProvider locale={locale}>
    <SidebarProvider className="bg-frame">
      <AppSidebar project={null} projects={brands} user={user} />
      <SidebarInset className="relative min-w-0 border bg-panel md:peer-data-[variant=inset]:shadow-none">
        <div className="flex items-center gap-2 px-4 pt-4 md:hidden">
          <SidebarTrigger />
          <span className="font-semibold">{t("All brands")}</span>
        </div>
        <NewBrandDialogProvider>
          {brands.length === 0 ? (
            <FirstRun name={user.name} t={t} />
          ) : (
            <main className="mx-auto flex w-full max-w-[1200px] min-w-0 flex-col gap-5 p-4 sm:p-5 md:p-7">
              <BrandShortcuts brandIds={brands.map((b) => b.id)} />
              <header className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">
                    {now.toLocaleDateString(dateLocale(locale), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
                  </p>
                  <h1 className="mt-1 font-heading text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{t("All brands")}</h1>
                  <Suspense fallback={<Skeleton className="mt-2 h-5 w-72 max-w-full" />}>
                    <Summary />
                  </Suspense>
                </div>
                <NewBrandButton />
              </header>

              <section aria-labelledby="brands-heading" className="flex flex-col gap-3">
                <h2 id="brands-heading" className="sr-only">
                  {t("Your brands")}
                </h2>
                <Suspense fallback={<CardsSkeleton count={brands.length} />}>
                  <BrandCards />
                </Suspense>
              </section>
            </main>
          )}
        </NewBrandDialogProvider>
      </SidebarInset>
    </SidebarProvider>
    </I18nProvider>
  );
}

async function Summary() {
  const [{ pulses, today }, t] = await Promise.all([loadBrandPulse(), getT()]);
  return <p className="mt-1 text-muted-foreground">{summaryLine(pulses, today, t)}</p>;
}


const CARD_GRID = "grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))]";

async function BrandCards() {
  const [{ pulses, today }, t] = await Promise.all([loadBrandPulse(), getT()]);
  return (
    <div className={CARD_GRID}>
      {pulses.map((p) => (
        <BrandCard key={p.brand.id} pulse={p} today={today} t={t} />
      ))}
      <AddBrandCard />
    </div>
  );
}

function FirstRun({ name, t }: { name: string; t: T }) {
  const firstName = name.split(" ")[0];
  return (
    <main className="flex flex-1 items-start justify-center p-4 sm:items-center sm:p-8">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgba(17,17,17,0.04)] sm:p-7">
        <p className="text-sm text-muted-foreground">
          {firstName && firstName !== "You" ? t("Welcome, {name}", { name: firstName }) : t("Welcome")}
        </p>
        <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight">{t("Set up your first brand")}</h1>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">{t("Postbrain learns each brand's voice separately. Add the others later.")}</p>
        <CreateBrandForm />
      </div>
    </main>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-svh gap-2 bg-frame p-2">
      <Skeleton className="hidden w-60 md:block" />
      <div className="flex flex-1 flex-col gap-5 rounded-xl border bg-panel p-5 md:p-7">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    </div>
  );
}

function CardsSkeleton({ count }: { count: number }) {
  return (
    <div className={CARD_GRID}>
      {Array.from({ length: count + 1 }, (_, i) => (
        <Skeleton key={i} className="h-64 rounded-2xl" />
      ))}
    </div>
  );
}
