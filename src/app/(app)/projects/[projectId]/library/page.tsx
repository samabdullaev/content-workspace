import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { SectionTabs } from "@/components/app/section-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/server";
import { ASSET_COLUMNS, TEXT_ASSET_KINDS, type Asset } from "./fields";
import { LibraryView } from "./library-view";

async function Library({ params }: Pick<PageProps<"/projects/[projectId]/library">, "params">) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const [assets, channels, membership] = await Promise.all([
    supabase
      .from("assets")
      .select(ASSET_COLUMNS)
      .eq("project_id", projectId)
      .in("kind", TEXT_ASSET_KINDS)
      .not("text_value", "is", null)
      .order("created_at", { ascending: true }),
    supabase.from("channels").select("id, name, platform").eq("project_id", projectId).order("created_at", { ascending: true }),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", claims?.claims.sub ?? "").maybeSingle(),
  ]);
  if (assets.error) throw new Error(assets.error.message);
  if (channels.error) throw new Error(channels.error.message);
  if (membership.error) throw new Error(membership.error.message);

  return (
    <LibraryView
      projectId={projectId}
      assets={assets.data as Asset[]}
      channels={channels.data}
      canEdit={membership.data?.role === "owner" || membership.data?.role === "editor"}
    />
  );
}

export default function LibraryPage({ params }: PageProps<"/projects/[projectId]/library">) {
  return (
    <PageBody>
      <SectionTabs section="brand" active="library" />
      <PageHeader
        title="Library"
        description="Text Postbrain reuses as-is: sign-offs and links, names to spell exactly, and posts whose style you like."
      />
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Library params={params} />
      </Suspense>
    </PageBody>
  );
}
