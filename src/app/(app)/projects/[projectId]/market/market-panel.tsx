"use client";

import { RefreshCwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import type { MarketBriefRow } from "@/lib/research/brief";
import { briefDateLabel } from "@/lib/research/brief-date";
import { BriefView, ResearchForm } from "./market-research";

/** Insights → Market: the latest brief in full, with "Run again" for owners and editors. */
export function MarketPanel({ projectId, row: initialRow, canEdit }: { projectId: string; row: MarketBriefRow | null; canEdit: boolean }) {
  const t = useT();
  const router = useRouter();
  const [row, setRow] = useState(initialRow);
  const [formOpen, setFormOpen] = useState(false);

  function done(next: MarketBriefRow) {
    setRow(next);
    setFormOpen(false);
    router.refresh();
  }

  return (
    <section aria-labelledby="market-title" className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="market-title" className="font-heading text-base font-semibold">
            {t("Market research")}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {row
              ? [
                  t("Researched {date}", { date: briefDateLabel(row.created_at) }),
                  t(row.brief.web_searches === 1 ? "{count} web search" : "{count} web searches", { count: row.brief.web_searches }),
                  t(row.channel_stats.length === 1 ? "{count} channel read." : "{count} channels read.", { count: row.channel_stats.length }),
                ].join(" · ") + ` ${t("Pillar suggestions and month plans use this brief.")}`
              : t("What works in your niche: audience, competitors and pillars backed by sources. Pillar suggestions and plans use it once it exists.")}
          </p>
        </div>
        {row && canEdit && !formOpen ? (
          <Button type="button" variant="outline" size="sm" onClick={() => setFormOpen(true)}>
            <RefreshCwIcon /> {t("Run again")}
          </Button>
        ) : null}
      </header>

      {canEdit && (formOpen || !row) ? (
        <div className={row ? "rounded-xl border bg-panel p-3 sm:p-4" : undefined}>
          <ResearchForm
            projectId={projectId}
            initial={row?.inputs}
            onDone={done}
            onCancel={row ? () => setFormOpen(false) : undefined}
            submitLabel={row ? "Run research again" : "Run research"}
          />
        </div>
      ) : null}

      {!row && !canEdit ? <p className="text-sm text-muted-foreground">{t("No market research yet. An owner or editor can run it.")}</p> : null}
      {row ? <BriefView row={row} variant="full" /> : null}
    </section>
  );
}
