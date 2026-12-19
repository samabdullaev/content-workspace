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
      "id, title, raw_input, angle, body, language, status, planned_for, scheduled_at, published_at, external_post_id, publish_error, check_text, check_media, check_design, rubric_id, channel_id, parent_id, platform_fields, published_url, published_body, published_buttons, created_at, updated_at, recurrence_id",
    )
    .eq("id", itemId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!item) notFound();

  const { data: claims } = await supabase.auth.getClaims();
  // Versions: an original and its per-channel children. A child's family is its parent's.
  const familyRoot = item.parent_id ?? item.id;
  const [options, rules, rubric, channel, family, parent, brandChannels, membership, recurrence] = await Promise.all([
    supabase.from("draft_options").select("id, label, body, chosen").eq("item_id", itemId).order("created_at"),
    // Only the rules learned from this post's edit, waiting for an answer.
    supabase
      .from("brand_rules")
      .select("id, kind, text, evidence, source")
      .eq("project_id", projectId)
      .eq("item_id", itemId)
      .eq("status", "proposed")
      .order("created_at"),
    item.rubric_id ? supabase.from("rubrics").select("name, color").eq("id", item.rubric_id).single() : Promise.resolve({ data: null, error: null }),
    item.channel_id ? supabase.from("channels").select("name, handle, platform, external_id").eq("id", item.channel_id).single() : Promise.resolve({ data: null, error: null }),
    supabase
      .from("content_items")
      .select("id, channel_id, status")
      .eq("project_id", projectId)
      .eq("parent_id", familyRoot)
      .order("created_at"),
    item.parent_id
      ? supabase.from("content_items").select("id, title, channel_id, status").eq("id", item.parent_id).eq("project_id", projectId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.from("channels").select("id, platform, name, language").eq("project_id", projectId).order("created_at"),
    supabase.from("project_members").select("role").eq("project_id", projectId).eq("user_id", claims?.claims.sub ?? "").maybeSingle(),
    item.recurrence_id
      ? supabase.from("recurrences").select("id, every, weekdays, weeks, starts_on").eq("id", item.recurrence_id).eq("project_id", projectId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  for (const res of [options, rules, rubric, channel, family, parent, brandChannels, membership, recurrence]) if (res.error) throw new Error(res.error.message);

  const order = { agent: -1, typical: 0, bold: 1, rare: 2 };
  return (
    <ItemEditor
      key={item.id}
      projectId={projectId}
      item={item}
      options={[...options.data!].sort((a, b) => order[a.label] - order[b.label])}
      proposedRules={rules.data!}
      rubric={rubric.data}
      channel={channel.data}
      versions={{
        parent: parent.data ? { id: parent.data.id, title: parent.data.title } : null,
        original: parent.data ?? { id: item.id, channel_id: item.channel_id, status: item.status },
        children: family.data!,
      }}
      brandChannels={brandChannels.data!}
      recurrence={recurrence.data}
      canEdit={membership.data?.role === "owner" || membership.data?.role === "editor"}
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
