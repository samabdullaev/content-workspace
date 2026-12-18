import { Suspense } from "react";
import { AppSidebar } from "@/components/app/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { brandNow } from "@/lib/dates";
import { canCreatePosts, loadBrandPulse, loadWorkspace, summaryLine } from "@/lib/data/brand-pulse";
import { BrandCard } from "./brand-card";
import { BrandShortcuts } from "./brand-shortcuts";
import { CaptureBar } from "./capture-bar";
import { Kbd } from "./brand-bits";
import { CreateBrandForm } from "./create-project-form";
import { NeedsYou } from "./needs-you";
import { AddBrandCard, NewBrandButton, NewBrandDialogProvider } from "./new-brand-dialog";

export default function AllBrandsPage() {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AllBrands />
    </Suspense>
  );
}

async function AllBrands() {
  const workspace = await loadWorkspace();
  const { brands, rubrics, user } = workspace;
  const now = brandNow();
  const capturable = brands.filter((b) => canCreatePosts(b.role));

  return (
    <SidebarProvider className="bg-frame">
      <AppSidebar project={null} projects={brands} user={user} />
      <SidebarInset className="min-w-0 border bg-panel md:peer-data-[variant=inset]:shadow-none">
        <div className="flex items-center gap-2 px-4 pt-4 md:hidden">
          <SidebarTrigger />
          <span className="font-semibold">All brands</span>
        </div>
        <NewBrandDialogProvider>
          {brands.length === 0 ? (
            <FirstRun name={user.name} />
          ) : (
            <main className="mx-auto flex w-full max-w-[1200px] min-w-0 flex-col gap-5 p-4 sm:p-5 md:p-7">
              <BrandShortcuts brandIds={brands.map((b) => b.id)} />
              <header className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">
                    {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
                  </p>
                  <h1 className="mt-1 font-heading text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">All brands</h1>
                  <Suspense fallback={<Skeleton className="mt-2 h-5 w-72 max-w-full" />}>
                    <Summary />
                  </Suspense>
                </div>
                <NewBrandButton />
              </header>

              {capturable.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  <CaptureBar
                    brands={capturable.map((b) => ({ id: b.id, name: b.name, type: b.type }))}
                    rubrics={rubrics
                      .filter((r) => r.active && capturable.some((b) => b.id === r.project_id))
                      .map((r) => ({ id: r.id, projectId: r.project_id, name: r.name, color: r.color }))}
                  />
                  <p className="hidden px-1 text-xs text-muted-foreground md:block">
                    <Kbd>C</Kbd> capture · <Kbd>1</Kbd>–<Kbd>{Math.min(brands.length, 9)}</Kbd> open a brand
                  </p>
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed bg-card/60 px-4 py-3 text-sm text-muted-foreground">
                  You review posts in these brands. Owners and editors can add ideas here.
                </p>
              )}

              <Suspense fallback={<NeedsYouSkeleton />}>
                <NeedsYouSection />
              </Suspense>

              <section aria-labelledby="brands-heading" className="flex flex-col gap-3">
                <h2 id="brands-heading" className="font-heading text-base font-semibold">
                  Your brands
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
  );
}

async function Summary() {
  const { pulses, today } = await loadBrandPulse();
  return <p className="mt-1 text-muted-foreground">{summaryLine(pulses, today)}</p>;
}

async function NeedsYouSection() {
  const { pulses } = await loadBrandPulse();
  return <NeedsYou pulses={pulses} />;
}

const CARD_GRID = "grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))]";

async function BrandCards() {
  const { pulses, today } = await loadBrandPulse();
  return (
    <div className={CARD_GRID}>
      {pulses.map((p) => (
        <BrandCard key={p.brand.id} pulse={p} today={today} />
      ))}
      <AddBrandCard />
    </div>
  );
}

function FirstRun({ name }: { name: string }) {
  const firstName = name.split(" ")[0];
  return (
    <main className="flex flex-1 items-start justify-center p-4 sm:items-center sm:p-8">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgba(17,17,17,0.04)] sm:p-7">
        <p className="text-sm text-muted-foreground">Welcome{firstName && firstName !== "You" ? `, ${firstName}` : ""}</p>
        <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight">Set up your first brand</h1>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">Postbrain learns each brand&apos;s voice separately. Add the others later.</p>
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
        <NeedsYouSkeleton />
      </div>
    </div>
  );
}

function NeedsYouSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-14 rounded-xl" />
      <Skeleton className="h-14 rounded-xl" />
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
