import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { TelegramBubble } from "@/app/(app)/projects/[projectId]/items/[itemId]/telegram-bubble";
import { Logo } from "@/components/brand/logo";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { PLATFORMS } from "@/lib/constants";
import { getLocale } from "@/lib/i18n/server";
import { makeT, type T } from "@/lib/i18n/translate";
import { createAdminClient } from "@/lib/supabase/admin";
import { ReviewItems, type ReviewItem } from "./review-items";

// Review links are secrets: never indexed, never sent on as a Referer.
export const metadata: Metadata = {
  title: "Review posts · Postbrain",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

// Shape returned by review_page() (supabase/migrations/20261219170000_collaboration.sql).
// It holds only the brand name, the scope and the in-scope posts' preview fields.
const pageSchema = z.object({
  brand: z.string(),
  item_scope: z.boolean(),
  period_start: z.string().nullable(),
  period_end: z.string().nullable(),
  expires_at: z.string(),
  items: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      body: z.string().nullable(),
      planned_for: z.string().nullable(),
      scheduled_at: z.string().nullable(),
      status: z.enum(["in_review", "approved", "scheduled", "published"]),
      channel_name: z.string().nullable(),
      platform: z.enum(["telegram", "linkedin", "instagram", "youtube", "x"]).nullable(),
    }),
  ),
});

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const timeInTashkent = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tashkent" });

function Gone({ t }: { t: T }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border bg-card p-6">
      <h1 className="font-heading text-xl font-semibold">{t("This review link doesn't work")}</h1>
      <p className="text-muted-foreground">{t("It may have expired or been turned off. Ask the team for a new link.")}</p>
    </div>
  );
}

async function Review({ params }: Pick<PageProps<"/review/[token]">, "params">) {
  await connection();
  const { token } = await params;
  const locale = await getLocale();
  const t = makeT(locale);
  if (!TOKEN.test(token)) return <Gone t={t} />;
  const { data, error } = await createAdminClient().rpc("review_page", { p_token: token });
  if (error) throw new Error("Couldn't load this review.");
  if (data === null) return <Gone t={t} />;
  const page = pageSchema.parse(data);

  const items: ReviewItem[] = page.items.map((i) => {
    const time = i.scheduled_at ? timeInTashkent(i.scheduled_at) : undefined;
    const text = i.body?.trim() ? i.body : t("No text yet.");
    const platform = i.platform ?? "telegram";
    return {
      id: i.id,
      title: i.title,
      status: i.status,
      dateLabel: [
        i.planned_for ? day(i.planned_for) : t("No date yet"),
        time,
        i.channel_name ? `${PLATFORMS[platform].label} · ${i.channel_name}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      preview:
        platform === "telegram" ? (
          <TelegramBubble channelName={i.channel_name ?? page.brand} time={time}>
            <p className="text-[15px] leading-snug break-words whitespace-pre-wrap">{text}</p>
          </TelegramBubble>
        ) : (
          <div className="rounded-xl border bg-background p-4 text-[15px] leading-relaxed break-words whitespace-pre-wrap">{text}</div>
        ),
    };
  });

  const scope = page.item_scope
    ? t("One post shared with you for review.")
    : t("Posts planned {start} – {end}.", { start: day(page.period_start!), end: day(page.period_end!) });
  const waiting = items.filter((i) => i.status === "in_review").length;

  return (
    <I18nProvider locale={locale}>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{t("Review for")}</p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{page.brand}</h1>
        <p className="text-muted-foreground">
          {scope} {waiting ? t("{count} waiting for your OK.", { count: waiting }) : t("Nothing is waiting for you right now.")}
        </p>
      </div>
      {items.length ? (
        <ReviewItems token={token} items={items} />
      ) : (
        <p className="rounded-2xl border bg-card p-6 text-muted-foreground">{t("No posts to review here yet. Check back later.")}</p>
      )}
    </I18nProvider>
  );
}

async function MadeWith() {
  const t = makeT(await getLocale());
  return (
    <Link href="/" className="flex items-center gap-2">
      {t("Made with")} <Logo className="h-4" />
    </Link>
  );
}

export default function ReviewPage({ params }: PageProps<"/review/[token]">) {
  return (
    <main className="flex min-h-svh flex-col bg-background">
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
          <Review params={params} />
        </Suspense>
      </div>
      <footer className="flex justify-center py-6 text-xs text-muted-foreground">
        <Suspense fallback={<Logo className="h-4" />}>
          <MadeWith />
        </Suspense>
      </footer>
    </main>
  );
}
