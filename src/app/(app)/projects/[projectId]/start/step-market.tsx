"use client";

import { ArrowRightIcon, RefreshCwIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { MarketBriefRow } from "@/lib/research/brief";
import { briefDateLabel } from "@/lib/research/brief-date";
import { BriefView, ResearchForm } from "../brain/market-research";
import { StepFrame, useStartNav } from "./step-frame";
import type { SetupState } from "./steps";

export function StepMarket({ state }: { state: SetupState }) {
  const { projectId } = state;
  const { go, refresh } = useStartNav(projectId);
  const [row, setRow] = useState<MarketBriefRow | null>(state.market);
  const [formOpen, setFormOpen] = useState(state.market === null);

  if (!state.brand.onboarded) {
    return (
      <StepFrame step="market" title="Market research" description="Research needs the brand brain first, so it knows who you serve." onSkip={() => go("voice")}>
        <Button type="button" className="self-start" onClick={() => go("brand")}>
          Go to About your brand
        </Button>
      </StepFrame>
    );
  }

  function done(next: MarketBriefRow) {
    setRow(next);
    setFormOpen(false);
    refresh();
  }

  const hasPillars = (row?.brief.recommended_pillars.length ?? 0) > 0;

  return (
    <StepFrame
      step="market"
      title="See what works in your market"
      description="Name a few competitor or similar Telegram channels. Postbrain reads their public posts, searches the web, and suggests pillars with the evidence behind them. Takes about 1–2 minutes."
      onSkip={row ? undefined : () => go("voice")}
      actions={
        row && !formOpen ? (
          <>
            {hasPillars ? (
              <Button type="button" onClick={() => go("pillars")}>
                Use these pillars
                <ArrowRightIcon />
              </Button>
            ) : null}
            <Button type="button" variant={hasPillars ? "outline" : "default"} onClick={() => go("voice")}>
              Continue to voice
            </Button>
            <Button type="button" variant="ghost" onClick={() => setFormOpen(true)}>
              <RefreshCwIcon /> Run again
            </Button>
          </>
        ) : undefined
      }
    >
      {formOpen ? (
        <ResearchForm
          projectId={projectId}
          initial={row?.inputs}
          onDone={done}
          onCancel={row ? () => setFormOpen(false) : undefined}
          submitLabel={row ? "Run research again" : "Run research"}
        />
      ) : null}
      {row && !formOpen ? (
        <>
          <p className="text-xs text-muted-foreground">
            Researched {briefDateLabel(row.created_at)}.{" "}
            <Link href={`/projects/${projectId}/brain?tab=market`} className="font-medium text-foreground underline-offset-4 hover:underline">
              See the full brief
            </Link>{" "}
            (competitors, channel numbers, what to avoid) in Brand brain.
          </p>
          <BriefView row={row} variant="summary" />
        </>
      ) : null}
    </StepFrame>
  );
}
