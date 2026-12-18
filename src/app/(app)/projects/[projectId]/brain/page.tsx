import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/server";
import { BrandOnboarding } from "./brand-onboarding";
import { BrandProfileForm } from "./brand-profile-form";
import { RulesList } from "./rules-list";

async function Brain({ params }: Pick<PageProps<"/projects/[projectId]/brain">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const [profileRes, rulesRes] = await Promise.all([
    supabase.from("brand_profiles").select("*").eq("project_id", projectId).single(),
    supabase
      .from("brand_rules")
      .select("id, kind, text, source, status, evidence")
      .eq("project_id", projectId)
      .in("status", ["active", "proposed"])
      .order("created_at", { ascending: true }),
  ]);
  if (profileRes.error) throw new Error(profileRes.error.message);
  if (rulesRes.error) throw new Error(rulesRes.error.message);

  const profile = profileRes.data;
  if (!profile.onboarding_path) return <BrandOnboarding projectId={projectId} />;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <BrandProfileForm projectId={projectId} profile={profile} />
      <div className="flex flex-col gap-5 xl:sticky xl:top-5">
        <RulesList projectId={projectId} rules={rulesRes.data} />
        {profile.voice_samples.length > 0 ? (
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="font-heading text-base font-semibold">Voice samples</h2>
            <p className="mt-1 text-sm text-muted-foreground">Your own posts. Drafts imitate these.</p>
            <ul className="mt-3 flex flex-col gap-2">
              {profile.voice_samples.map((sample, i) => (
                <li key={i} className="rounded-xl bg-background p-3 text-sm leading-relaxed whitespace-pre-line">
                  {sample}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

export default function BrainPage({ params }: PageProps<"/projects/[projectId]/brain">) {
  return (
    <PageBody>
      <PageHeader title="Brand brain" description="Who this brand is, who it talks to and the rules every draft follows." />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Brain params={params} />
      </Suspense>
    </PageBody>
  );
}
