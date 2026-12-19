"use client";

import { ArrowRightIcon, Loader2Icon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useT } from "@/components/i18n/i18n-provider";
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
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [observations, setObservations] = useState<Observation[] | null>(null);
  const [proposed, setProposed] = useState(0);
  const ready = withResults >= MIN_POSTS;

  function run() {
    startTransition(async () => {
      const res = await reviewWhatWorked(projectId, month);
      if (res.error) {
        toast.error(res.error, { action: { label: t("Retry"), onClick: run } });
        return;
      }
      setObservations(res.observations ?? []);
      setProposed(res.proposed ?? 0);
      if (res.proposed) toast.success(t(res.proposed === 1 ? "{count} rule proposed for Brand brain" : "{count} rules proposed for Brand brain", { count: res.proposed }));
    });
  }

  return (
    <section aria-labelledby="what-worked" className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="what-worked" className="font-heading text-base font-semibold">
            {t("What worked")}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {ready
              ? t("Postbrain reads the numbers for {count} posts and suggests rules. The maths is done here, not by the AI.", { count: withResults })
              : t("Not enough data yet: log results for {min} posts to unlock this ({count} of {min}).", { min: MIN_POSTS, count: withResults })}
          </p>
        </div>
        {canEdit ? (
          <Button onClick={run} disabled={!ready || pending} title={t("Uses AI credits from your plan (up to {limit} AI requests a day)", { limit: dailyLimit })}>
            {pending ? <Loader2Icon className="animate-spin" /> : <SparklesIcon />}
            {pending ? t("Reading results…") : observations ? t("Run again") : t("Find what worked")}
          </Button>
        ) : null}
      </div>

      {observations ? (
        observations.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No clear pattern this month.")}</p>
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
                    {o.strength === "moderate" ? t("Moderate") : t("Weak signal")}
                  </span>
                  <p className="min-w-0 flex-1 text-sm leading-relaxed break-words">{o.text}</p>
                </div>
                <p className="mt-1 text-xs leading-relaxed break-words text-muted-foreground">
                  {t("Evidence:")} {o.evidence}
                </p>
              </li>
            ))}
          </ol>
        )
      ) : null}

      {observations && proposed > 0 ? (
        <Button variant="outline" size="sm" className="self-start" nativeButton={false} render={<Link href={`/projects/${projectId}/brain`} />}>
          {t(proposed === 1 ? "Review {count} proposed rule in Brand brain" : "Review {count} proposed rules in Brand brain", { count: proposed })} <ArrowRightIcon />
        </Button>
      ) : null}
    </section>
  );
}
