"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AiError, generate } from "@/lib/ai/client";
import { brandToday } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import { loadBrandContext } from "@/lib/ai/context";
import { CAMPAIGN_SYSTEM, campaignChainSchema } from "@/lib/ai/prompts/campaign";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { MAX_OFFSET, MIN_OFFSET, addDays, dayOffset, offsetLabel } from "./campaign-options";

type Result = { error?: string; ok?: boolean };
export type CreateCampaignState = Result & { id?: string; plan?: boolean };

const E = Constants.public.Enums;
const idSchema = z.string().uuid();

/** The result with its error message in the user's UI language (messages are keyed by their English text). */
async function localized<R extends { error?: string }>(result: R): Promise<R> {
  if (!result.error) return result;
  return { ...result, error: (await getT())(result.error) };
}

function campaignsPath(projectId: string) {
  return `/projects/${projectId}/campaigns`;
}

const campaignSchema = z.object({
  name: z.string().trim().min(1, "Give it a name.").max(120),
  type: z.enum(E.campaign_type),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  time: z.string().regex(/^\d{2}:\d{2}$/).or(z.literal("")),
  details: z.string().trim().max(4000),
  intent: z.enum(["plan", "create"]).default("create"),
});

async function createCampaignImpl(projectId: string, _: CreateCampaignState, formData: FormData): Promise<CreateCampaignState> {
  const parsed = campaignSchema.safeParse({ time: "", details: "", ...Object.fromEntries(formData) });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { name, type, date, time, details, intent } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("campaigns")
    .insert({
      project_id: projectId,
      name,
      type,
      // Stored as the local wall-clock time; the brand's timezone setting comes later.
      starts_at: `${date}T${time || "00:00"}:00Z`,
      details: details || null,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath(campaignsPath(projectId));
  return { ok: true, id: data.id, plan: intent === "plan" };
}

// Undo data: the campaign row and its accepted posts (the FK nulls campaign_id on delete).
const snapshotSchema = z.object({
  campaign: z.object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(120),
    type: z.enum(E.campaign_type),
    starts_at: z.string().max(40),
    details: z.string().max(4000).nullable(),
    status: z.enum(E.campaign_status),
    created_at: z.string().max(40),
  }),
  itemIds: z.array(z.string().uuid()).max(500),
});
export type CampaignSnapshot = z.infer<typeof snapshotSchema>;

async function deleteCampaignImpl(projectId: string, campaignId: string): Promise<{ error?: string; snapshot?: CampaignSnapshot }> {
  if (!idSchema.safeParse(campaignId).success) return { error: "Campaign not found." };
  const supabase = await createClient();
  const [campaign, items] = await Promise.all([
    supabase
      .from("campaigns")
      .select("id, name, type, starts_at, details, status, created_at")
      .eq("id", campaignId)
      .eq("project_id", projectId)
      .single(),
    supabase.from("content_items").select("id").eq("project_id", projectId).eq("campaign_id", campaignId).eq("is_suggestion", false),
  ]);
  if (campaign.error) return { error: "Campaign not found." };
  if (items.error) return { error: items.error.message };

  // Unreviewed proposals belong to the chain only; without this they'd leak into the plan's suggestions.
  const clear = await supabase.from("content_items").delete().eq("project_id", projectId).eq("campaign_id", campaignId).eq("is_suggestion", true);
  if (clear.error) return { error: clear.error.message };
  const { data, error } = await supabase.from("campaigns").delete().eq("id", campaignId).eq("project_id", projectId).select("id");
  if (error) return { error: error.message };
  if (data.length === 0) return { error: "You can't delete this campaign." };

  revalidatePath(campaignsPath(projectId));
  return { snapshot: { campaign: campaign.data, itemIds: items.data.map((i) => i.id) } };
}

async function restoreCampaignImpl(projectId: string, snapshot: CampaignSnapshot): Promise<Result> {
  const parsed = snapshotSchema.safeParse(snapshot);
  if (!parsed.success) return { error: "Can't undo this delete." };
  const { campaign, itemIds } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("campaigns").insert({ project_id: projectId, ...campaign });
  if (error) return { error: error.message };
  if (itemIds.length > 0) {
    const relink = await supabase
      .from("content_items")
      .update({ campaign_id: campaign.id })
      .eq("project_id", projectId)
      .is("campaign_id", null)
      .in("id", itemIds);
    if (relink.error) return { error: relink.error.message };
  }
  revalidatePath(campaignsPath(projectId));
  return { ok: true };
}

/** "Tuesday" for "2026-12-22": the model gets weekdays from us, not from its own date arithmetic. */
function weekday(isoDay: string) {
  return new Date(`${isoDay}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
}

// Plans the chain, or fills its gaps: accepted posts go into the prompt so the AI proposes only
// what's missing (this used to create a second, near-duplicate chain).
async function planChainImpl(projectId: string, campaignId: string): Promise<Result & { count?: number }> {
  if (!idSchema.safeParse(campaignId).success) return { error: "Campaign not found." };
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims.sub;
    if (!userId) return { error: "Your session expired. Sign in again." };

    const [{ data: campaign, error }, accepted] = await Promise.all([
      supabase.from("campaigns").select("id, name, type, starts_at, details").eq("id", campaignId).eq("project_id", projectId).single(),
      supabase
        .from("content_items")
        .select("title, planned_for, angle")
        .eq("project_id", projectId)
        .eq("campaign_id", campaignId)
        .eq("is_suggestion", false)
        .neq("status", "archived")
        .order("planned_for"),
    ]);
    if (error) return { error: "Campaign not found." };
    if (accepted.error) return { error: accepted.error.message };

    const context = await loadBrandContext(projectId);
    if (!context.onboarded) return { error: "Set up the brand brain first." };

    const eventDay = campaign.starts_at.slice(0, 10);
    // Nothing can be posted before today: a launch 3 days away gets no T-5 teaser.
    const earliest = Math.max(MIN_OFFSET, dayOffset(eventDay, brandToday()));
    if (earliest > MAX_OFFSET) return { error: "This campaign is over. There are no days left to plan." };
    const acceptedLines = accepted.data.map(
      (p) => `- ${p.planned_for ? offsetLabel(dayOffset(eventDay, p.planned_for)) : "no date"}: ${p.title}${p.angle ? ` (${p.angle})` : ""}`,
    );
    const result = await generate({
      action: "campaign_chain",
      userId,
      projectId,
      system: CAMPAIGN_SYSTEM,
      context: context.text,
      prompt: `<campaign>
Name: ${campaign.name}
Type: ${campaign.type}
Date: ${eventDay} (${weekday(eventDay)})${campaign.starts_at.slice(11, 16) !== "00:00" ? `, ${campaign.starts_at.slice(11, 16)}` : ""}
Details: ${campaign.details ?? "(none)"}
</campaign>

<accepted_posts>
${acceptedLines.join("\n") || "(none yet)"}
</accepted_posts>

Today is ${brandToday()} (${weekday(brandToday())}), so the earliest offset_days you may use is ${earliest} (${offsetLabel(earliest)}). Fit the chain into the days that are left.

${acceptedLines.length ? "Propose only the posts this chain is still missing." : "Plan the chain of posts."}`,
      schema: campaignChainSchema,
    });

    const rubricByName = new Map(context.rubrics.map((r) => [r.name.toLowerCase(), r]));
    const fallbackChannel = context.channels.find((c) => c.platform === "telegram")?.id ?? context.channels[0]?.id ?? null;
    const rows = result.posts
      .filter((p) => p.offset_days >= earliest && p.offset_days <= MAX_OFFSET && p.title.trim())
      .sort((a, b) => a.offset_days - b.offset_days)
      .map((p) => {
        const rubric = rubricByName.get(p.rubric_name.toLowerCase());
        return {
          project_id: projectId,
          campaign_id: campaignId,
          rubric_id: rubric?.id ?? null,
          channel_id: rubric?.channel_id ?? fallbackChannel,
          title: p.title.trim().slice(0, 200),
          angle: p.angle.slice(0, 1000),
          planned_for: addDays(eventDay, p.offset_days),
          source: "campaign" as const,
          is_suggestion: true,
          created_by: userId,
        };
      });

    const clear = await supabase.from("content_items").delete().eq("project_id", projectId).eq("campaign_id", campaignId).eq("is_suggestion", true);
    if (clear.error) return { error: clear.error.message };
    if (rows.length === 0) {
      if (accepted.data.length > 0) return { ok: true, count: 0 };
      return { error: "No posts were proposed. Add more details and try again." };
    }
    const insert = await supabase.from("content_items").insert(rows);
    if (insert.error) return { error: insert.error.message };

    revalidatePath(campaignsPath(projectId));
    return { ok: true, count: rows.length };
  } catch (err) {
    if (err instanceof AiError) return { error: err.message };
    throw err;
  }
}

// Moves a proposed post to another day of the chain. The offset is never stored: planned_for is
// the single source of truth, computed here from the campaign's own date.
async function moveProposalImpl(projectId: string, campaignId: string, itemId: string, offset: number): Promise<Result> {
  if (!idSchema.safeParse(campaignId).success || !idSchema.safeParse(itemId).success) return { error: "Post not found." };
  const parsedOffset = z.number().int().min(MIN_OFFSET).max(MAX_OFFSET).safeParse(offset);
  if (!parsedOffset.success) return { error: (await getT())("Pick a day between {from} and {to}.", { from: offsetLabel(MIN_OFFSET), to: offsetLabel(MAX_OFFSET) }) };

  const supabase = await createClient();
  const { data: campaign, error } = await supabase.from("campaigns").select("starts_at").eq("id", campaignId).eq("project_id", projectId).single();
  if (error) return { error: "Campaign not found." };
  const day = addDays(campaign.starts_at.slice(0, 10), parsedOffset.data);
  if (day < brandToday()) return { error: "That day has passed. Pick today or later." };
  const { data, error: updateError } = await supabase
    .from("content_items")
    .update({ planned_for: day })
    .eq("id", itemId)
    .eq("project_id", projectId)
    .eq("campaign_id", campaignId)
    .eq("is_suggestion", true)
    .select("id");
  if (updateError) return { error: updateError.message };
  if (data.length === 0) return { error: "That proposal is gone. Refresh the page." };
  revalidatePath(campaignsPath(projectId));
  return { ok: true };
}

const idsSchema = z.array(z.string().uuid()).max(30);

async function acceptChainImpl(projectId: string, campaignId: string, ids: string[]): Promise<Result> {
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success || parsed.data.length === 0) return { error: "Nothing selected." };
  const supabase = await createClient();
  const accept = await supabase
    .from("content_items")
    .update({ is_suggestion: false })
    .eq("project_id", projectId)
    .eq("campaign_id", campaignId)
    .eq("is_suggestion", true)
    .in("id", parsed.data);
  if (accept.error) return { error: accept.error.message };
  const discard = await supabase.from("content_items").delete().eq("project_id", projectId).eq("campaign_id", campaignId).eq("is_suggestion", true);
  if (discard.error) return { error: discard.error.message };
  revalidatePath(campaignsPath(projectId));
  revalidatePath(`/projects/${projectId}/plan`);
  return { ok: true };
}

async function discardChainImpl(projectId: string, campaignId: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("content_items")
    .delete()
    .eq("project_id", projectId)
    .eq("campaign_id", campaignId)
    .eq("is_suggestion", true);
  if (error) return { error: error.message };
  revalidatePath(campaignsPath(projectId));
  return { ok: true };
}

// Exported actions: each returns its error in the user's UI language.

export async function createCampaign(projectId: string, _: CreateCampaignState, formData: FormData): Promise<CreateCampaignState> {
  return localized(await createCampaignImpl(projectId, _, formData));
}

export async function deleteCampaign(projectId: string, campaignId: string): Promise<{ error?: string; snapshot?: CampaignSnapshot }> {
  return localized(await deleteCampaignImpl(projectId, campaignId));
}

export async function restoreCampaign(projectId: string, snapshot: CampaignSnapshot): Promise<Result> {
  return localized(await restoreCampaignImpl(projectId, snapshot));
}

export async function planChain(projectId: string, campaignId: string): Promise<Result & { count?: number }> {
  return localized(await planChainImpl(projectId, campaignId));
}

export async function moveProposal(projectId: string, campaignId: string, itemId: string, offset: number): Promise<Result> {
  return localized(await moveProposalImpl(projectId, campaignId, itemId, offset));
}

export async function acceptChain(projectId: string, campaignId: string, ids: string[]): Promise<Result> {
  return localized(await acceptChainImpl(projectId, campaignId, ids));
}

export async function discardChain(projectId: string, campaignId: string): Promise<Result> {
  return localized(await discardChainImpl(projectId, campaignId));
}
