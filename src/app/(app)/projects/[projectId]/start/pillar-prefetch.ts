"use client";

import { suggestRubrics } from "../rubrics/actions";

// Pillar suggestions take ~30 s of AI time. Setup starts them the moment the brand brain is confirmed and keeps the
// promise here (module scope survives client-side navigation between steps), so the Pillars step usually opens
// with them ready instead of a spinner.

type Suggested = Awaited<ReturnType<typeof suggestRubrics>>;

const pending = new Map<string, Promise<Suggested>>();

export function prefetchPillars(projectId: string) {
  if (!pending.has(projectId)) pending.set(projectId, suggestRubrics(projectId));
}

/** The prefetched suggestions (or a fresh request), used once: "Suggest again" always asks anew. */
export function takePillars(projectId: string): Promise<Suggested> {
  const promise = pending.get(projectId) ?? suggestRubrics(projectId);
  pending.delete(projectId);
  return promise;
}
