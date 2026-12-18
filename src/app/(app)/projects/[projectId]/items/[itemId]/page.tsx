import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageBody } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { createClient } from "@/lib/supabase/server";
import { ItemEditor } from "./item-editor";

async function Item({ params }: Pick<PageProps<"/projects/[projectId]/items/[itemId]">, "params">) {
  const { projectId, itemId } = await params;
  const supabase = await createClient();
  const { data: item, error } = await supabase
    .from("content_items")
    .select(
      "id, title, raw_input, body, language, status, planned_for, scheduled_at, published_at, external_post_id, publish_error, check_text, check_media, check_design, rubric_id, channel_id, created_at, updated_at",
    )
    .eq("id", itemId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!item) notFound();

  const [options, rules, rubric, channel] = await Promise.all([
    supabase.from("draft_options").select("id, label, body, chosen").eq("item_id", itemId).order("created_at"),
    // Only the rules learned from this post's edit, waiting for an answer.
    supabase
      .from("brand_rules")
      .select("id, kind, text, evidence")
      .eq("project_id", projectId)
      .eq("item_id", itemId)
      .eq("status", "proposed")
      .order("created_at"),
    item.rubric_id ? supabase.from("rubrics").select("name, color").eq("id", item.rubric_id).single() : Promise.resolve({ data: null, error: null }),
    item.channel_id ? supabase.from("channels").select("name, handle, platform, external_id").eq("id", item.channel_id).single() : Promise.resolve({ data: null, error: null }),
  ]);
  for (const res of [options, rules, rubric, channel]) if (res.error) throw new Error(res.error.message);

  const order = { typical: 0, bold: 1, rare: 2 };
  return (
    <ItemEditor
      key={item.id}
      projectId={projectId}
      item={item}
      options={[...options.data!].sort((a, b) => order[a.label] - order[b.label])}
      proposedRules={rules.data!}
      rubric={rubric.data}
      channel={channel.data}
    />
  );
}

export default function ItemPage({ params }: PageProps<"/projects/[projectId]/items/[itemId]">) {
  return (
    <PageBody>
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Item params={params} />
      </Suspense>
    </PageBody>
  );
}
