import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";
import { WelcomeForm } from "./welcome-form";

// "Tell us about you": shown once, right after sign-up (src/app/login/actions.ts), before the first brand.
async function Welcome({ searchParams }: Pick<PageProps<"/welcome">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(params.next);

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, onboarded_at")
    .eq("id", userId)
    .single();
  if (error) throw new Error(error.message);
  // Answered or skipped before: never show it again.
  if (profile.onboarded_at) redirect(next);

  const firstName = profile.full_name?.split(" ")[0];
  return (
    <>
      <p className="text-sm text-muted-foreground">Welcome{firstName ? `, ${firstName}` : ""}</p>
      <h1 className="mt-1 font-heading text-2xl font-semibold tracking-tight">Tell us about you</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Three quick questions, so Postbrain fits how you work. Skip any of them.</p>
      <WelcomeForm next={next} />
    </>
  );
}

function WelcomeSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-10" />
      <Skeleton className="h-10" />
      <Skeleton className="h-10" />
    </div>
  );
}

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <main className="flex min-h-svh flex-col items-center bg-frame p-4 sm:p-8">
      <Logo className="self-start" />
      <div className="my-auto w-full max-w-lg rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgba(17,17,17,0.04)] sm:p-7">
        <Suspense fallback={<WelcomeSkeleton />}>
          <Welcome searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
