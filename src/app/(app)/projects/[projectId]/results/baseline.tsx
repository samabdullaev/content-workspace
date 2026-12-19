import Link from "next/link";
import { PlatformMark } from "@/components/app/platform-mark";
import { loadHistoryBaselines } from "@/lib/history/data";
import { getT } from "@/lib/i18n/server";

const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

/**
 * "Before Postbrain: median N views" per channel, from the brand's imported history (posts published
 * before the brand was created here). Public counters, so approximate. Nothing shows without an import.
 */
export async function HistoryBaseline({ projectId, channels }: { projectId: string; channels: { id: string; name: string; platform: Parameters<typeof PlatformMark>[0]["platform"] }[] }) {
  const [baselines, t] = await Promise.all([loadHistoryBaselines(projectId), getT()]);
  const rows = baselines.map((b) => ({ ...b, channel: channels.find((c) => c.id === b.channelId) })).filter((b) => b.channel);
  if (rows.length === 0) return null;
  return (
    <section aria-label={t("Before Postbrain")} className="flex flex-col gap-1.5 rounded-2xl border bg-card px-4 py-3">
      {rows.map((b) => (
        <p key={b.channelId} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          <PlatformMark platform={b.channel!.platform} size={16} />
          <span className="font-medium">{b.channel!.name}</span>
          <span>
            {t("Before Postbrain: median")} <b className="tabular-nums">{b.medianViews.toLocaleString("en-US")}</b> {t("views")}
          </span>
          <span className="text-xs text-muted-foreground">
            {t("{count} posts", { count: b.posts })}, {MONTH.format(new Date(b.from))}–{MONTH.format(new Date(b.to))} · {t("public counter, approximate")} ·{" "}
            <Link href={`/projects/${projectId}/channels`} className="underline-offset-4 hover:underline">
              {t("re-import")}
            </Link>
          </span>
        </p>
      ))}
    </section>
  );
}
