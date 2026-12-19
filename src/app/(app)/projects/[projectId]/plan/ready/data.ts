import "server-only";
import { connection } from "next/server";
import { isReadyForReview } from "@/lib/autopilot/ready";
import { brandToday } from "@/lib/dates";
import { itemReason } from "@/lib/item-reason";
import { createClient } from "@/lib/supabase/server";
import { dayOf } from "../plan-rules";
import type { FailedItem } from "../plan-queue";
import type { ReadyGroups, ReadyItem } from "./types";

const ITEM_COLUMNS = "id, title, status, planned_for, rubric_id, channel_id, raw_input, scheduled_at, body, is_suggestion, publish_error";

// What Plan's "Ready for you" strip needs: posts that wait on the user, across all months.
export async function loadReady(projectId: string) {
  // "Today" must be read at request time, not during prerender.
  await connection();
  const today = brandToday();
  const supabase = await createClient();
  const [open, rubrics, channels] = await Promise.all([
    // Every unfinished, not-yet-scheduled post (bounded by nature: published/archived/scheduled are excluded).
    supabase
      .from("content_items")
      .select(`${ITEM_COLUMNS}, draft_options(chosen)`)
      .eq("project_id", projectId)
      .is("parent_id", null)
      .in("status", ["idea", "drafting", "in_review", "approved"])
      .order("planned_for", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true })
      .limit(300),
    supabase.from("rubrics").select("id, name, color").eq("project_id", projectId),
    supabase.from("channels").select("id, name, platform").eq("project_id", projectId),
  ]);
  for (const res of [open, rubrics, channels]) if (res.error) throw new Error(res.error.message);

  const rubricMap = new Map(rubrics.data!.map((r) => [r.id, r]));
  const channelMap = new Map(channels.data!.map((c) => [c.id, c]));
  const rows = open.data!;
  const toItem = (row: (typeof rows)[number]): ReadyItem => {
    const options = row.draft_options ?? [];
    const rubric = row.rubric_id ? rubricMap.get(row.rubric_id) : undefined;
    const channel = row.channel_id ? channelMap.get(row.channel_id) : undefined;
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      plannedFor: row.planned_for,
      reason: itemReason({ status: row.status, raw_input: row.raw_input, scheduled_at: row.scheduled_at, draft_options: options }),
      hasNotes: Boolean(row.raw_input?.trim()),
      optionCount: options.length,
      hasChosen: options.some((o) => o.chosen),
      rubric: rubric ? { id: rubric.id, name: rubric.name, color: rubric.color } : null,
      channel: channel ? { platform: channel.platform, name: channel.name } : null,
      body: row.body?.trim() ? row.body : null,
    };
  };

  // Posts whose last send failed are back in Approved with publish_error: they get their own group.
  const failed: FailedItem[] = rows
    .filter((r) => r.status === "approved" && r.publish_error !== null)
    .map((r) => ({ id: r.id, title: r.title, channel_id: r.channel_id, publish_error: r.publish_error }));
  const failedIds = new Set(failed.map((f) => f.id));
  const planned = rows.filter((r) => !r.is_suggestion && !failedIds.has(r.id));
  const late = planned.filter((r) => {
    const day = dayOf(r);
    return day !== null && day < today;
  });
  const lateIds = new Set(late.map((r) => r.id));
  const groups: ReadyGroups = {
    late: late.map(toItem),
    review: planned.filter((r) => r.status === "in_review" && !lateIds.has(r.id)).map(toItem),
    // Autopilot's drafts (and drafts on accepted or waiting ideas): the same rule as its "ready for your OK" count.
    drafts: rows.filter((r) => !lateIds.has(r.id) && isReadyForReview({ ...r, draft_options: r.draft_options ?? [] }, today)).map(toItem),
  };

  return { today, failed, groups, channels: channels.data! };
}
