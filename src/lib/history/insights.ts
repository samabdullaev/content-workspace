// Shape of a finished history run's "what we learned" (history_runs.insights). Shared by the server
// (writes it) and the UI (reads it, zod-checked so a malformed row can't break the page). Pure module.

import { z } from "zod";

export const storedInsightsSchema = z.object({
  findings: z.array(z.object({ headline: z.string(), detail: z.string() })),
  style: z.object({
    tone: z.string(),
    whatWorks: z.array(z.string()),
    formats: z.array(z.string()),
    signaturePhrases: z.array(z.string()),
  }),
  snippets: z.array(
    z.object({
      name: z.string(),
      text: z.string(),
      kind: z.enum(["header", "footer"]),
      why: z.string(),
      count: z.number(),
      channelId: z.string().nullable(),
    }),
  ),
  /** Numbers computed in code, per account read (not by the model). */
  accounts: z.array(
    z.object({
      platform: z.string(),
      account: z.string(),
      title: z.string(),
      channelId: z.string().nullable(),
      source: z.string(),
      postsRead: z.number(),
      firstPostAt: z.string().nullable(),
      lastPostAt: z.string().nullable(),
      postsPerWeek: z.number().nullable(),
      medianViews: z.number().nullable(),
      bestWeekday: z.string().nullable(),
      bestHour: z.string().nullable(),
      bestFormat: z.string().nullable(),
    }),
  ),
  pastedPosts: z.number(),
  websiteSummary: z.object({ url: z.string(), text: z.string() }).nullable(),
  voiceSamplesAdded: z.number(),
  rulesProposed: z.number(),
});
export type StoredInsights = z.infer<typeof storedInsightsSchema>;

export const RUN_STATUSES = ["running", "learning", "done", "failed"] as const;
export const IMPORT_STATUSES = ["queued", "running", "done", "failed"] as const;
/** A run still "running" after this long was cut off (the background job has a 5-minute limit). */
export const STALE_AFTER_MS = 6 * 60_000;

export type HistoryImportView = {
  id: string;
  platform: string;
  account: string;
  channelId: string | null;
  status: (typeof IMPORT_STATUSES)[number];
  postsFound: number;
  oldestAt: string | null;
  message: string | null;
  finishedAt: string | null;
};

export type HistoryRunView = {
  id: string;
  status: (typeof RUN_STATUSES)[number];
  message: string | null;
  createdAt: string;
  finishedAt: string | null;
  imports: HistoryImportView[];
  insights: StoredInsights | null;
};
