import { Suspense } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { loadSettingsBase } from "../data";
import { GeneralSettings } from "../settings-view";

async function General({ params }: Pick<PageProps<"/projects/[projectId]/settings/general">, "params">) {
  const { projectId } = await params;
  const { supabase, project, myRole } = await loadSettingsBase(projectId);
  const brand = await supabase.from("brand_profiles").select("languages").eq("project_id", projectId).maybeSingle();
  if (brand.error) throw new Error(brand.error.message);
  return <GeneralSettings project={project} languages={brand.data?.languages ?? []} myRole={myRole} />;
}

export default function GeneralSettingsPage({ params }: PageProps<"/projects/[projectId]/settings/general">) {
  return (
    <>
      <PageHeader title="General" description="The brand's name, type and industry. Owners can delete the brand here." />
      <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
        <General params={params} />
      </Suspense>
    </>
  );
}
