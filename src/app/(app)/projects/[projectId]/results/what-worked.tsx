"use client";

import { ArrowRightIcon, Loader2Icon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { reviewWhatWorked, type Observation } from "./actions";
import { MIN_POSTS } from "./stats";

export function WhatWorked({
  projectId,
  month,
  withResults,
  canEdit,
  dailyLimit,
}: {
  projectId: string;
  month: string;
  withResults: number;
  canEdit: boolean;
  dailyLimit: number;
}) {
  const [pending, startTransition] = useTransition();
  const [observations, setObservations] = useState<Observation[] | null>(null);
  const [proposed, setProposed] = useState(0);
  const ready = withResults >= MIN_POSTS;

  function run() {
    startTransition(async () => {
      const res = await reviewWhatWorked(projectId, month);
      if (res.error) {
        toast.error(res.error, { action: { label: "Retry", onClick: run } });
        return;
      }
      setObservations(res.observations ?? []);
      setProposed(res.proposed ?? 0);
      if (res.proposed) toast.success(`${res.proposed} rule${res.proposed === 1 ? "" : "s"} proposed for Brand brain`);
    });
  }

  return (
    <section aria-labelledby="what-worked" className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="what-worked" className="font-heading text-base font-semibold">
            What worked
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {ready
              ? `Postbrain reads the numbers for ${withResults} posts and suggests rules. The maths is done here, not by the AI.`
              : `Not enough data yet: log results for ${MIN_POSTS} posts to unlock this (${withResults} of ${MIN_POSTS}).`}
          </p>
        </div>
        {canEdit ? (
          <Button onClick={run} disabled={!ready || pending} title={`Uses AI credits from your plan (up to ${dailyLimit} AI requests a day)`}>
            {pending ? <Loader2Icon className="animate-spin" /> : <SparklesIcon />}
            {pending ? "Reading results…" : observations ? "Run again" : "Find what worked"}
          </Button>
        ) : null}
      </div>

      {observations ? (
        observations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No clear pattern this month.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {observations.map((o, i) => (
              <li key={i} className="rounded-xl border bg-panel p-3">
                <div className="flex items-start gap-2">
                  <span
                    className={cn(
                      "mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                      o.strength === "moderate" ? "bg-[#e5f6ec] text-[#18794e]" : "bg-[#f1f0ed] text-[#4a4945]",
                    )}
                  >
                    {o.strength === "moderate" ? "Moderate" : "Weak signal"}
                  </span>
                  <p className="min-w-0 flex-1 text-sm leading-relaxed break-words">{o.text}</p>
                </div>
                <p className="mt-1 text-xs leading-relaxed break-words text-muted-foreground">Evidence: {o.evidence}</p>
              </li>
            ))}
          </ol>
        )
      ) : null}

      {observations && proposed > 0 ? (
        <Button variant="outline" size="sm" className="self-start" nativeButton={false} render={<Link href={`/projects/${projectId}/brain`} />}>
          Review {proposed} proposed rule{proposed === 1 ? "" : "s"} in Brand brain <ArrowRightIcon />
        </Button>
      ) : null}
    </section>
  );
}
