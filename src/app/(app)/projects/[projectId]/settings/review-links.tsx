"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { addDaysIso, brandTodayIso, DatePicker, formatDay } from "@/components/app/controls/date-picker";
import { createReviewLink, revokeReviewLink } from "@/components/collab/actions";
import { formatWhen } from "@/components/collab/comments-panel";
import { REVIEW_LINK_EXPIRY_OPTIONS } from "@/components/collab/share-for-review-button";
import { linkFor, ShareLink } from "@/components/collab/share-link";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type ActiveReviewLink = {
  id: string;
  itemTitle: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
};

function PeriodLinkDialog({ projectId }: { projectId: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [days, setDays] = useState("7");
  const [url, setUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Button
        size="sm"
        onClick={() => {
          // Default: the next 7 days in brand time.
          const today = brandTodayIso();
          setStart(today);
          setEnd(addDaysIso(today, 6));
          setOpen(true);
        }}
      >
        {t("Share for review")}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) {
            setUrl(undefined);
            setError(undefined);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Share a period for review")}</DialogTitle>
            <DialogDescription>
              {t(
                "The client sees posts planned in these dates that are in review, approved, scheduled or published. They can approve or request changes without an account. Up to 31 days.",
              )}
            </DialogDescription>
          </DialogHeader>
          {url ? (
            <ShareLink url={url} text={t("Please review our upcoming posts")} />
          ) : (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  setError(undefined);
                  const r = await createReviewLink(projectId, { start, end }, Number(days));
                  if (r.error !== undefined) setError(r.error);
                  else setUrl(linkFor("review", r.token));
                });
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  {t("From")}
                  <DatePicker aria-label={t("From")} value={start} onChange={setStart} clearable={false} />
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  {t("To")}
                  <DatePicker aria-label={t("To")} value={end} onChange={setEnd} clearable={false} />
                </label>
              </div>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t("Link works for")}
                <SelectField
                  aria-label={t("Link works for")}
                  value={days}
                  onValueChange={setDays}
                  options={REVIEW_LINK_EXPIRY_OPTIONS.map((o) => ({ ...o, label: t(o.label), description: o.description && t(o.description) }))}
                />
              </label>
              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={pending || !start || !end}>
                {pending ? t("Creating…") : t("Create link")}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function LinkRow({ projectId, link }: { projectId: string; link: ActiveReviewLink }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const scope = link.periodStart && link.periodEnd
    ? `${formatDay(link.periodStart)} – ${formatDay(link.periodEnd)}`
    : t("Post: {title}", { title: link.itemTitle ?? t("deleted post") });
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{scope}</p>
        <p className="text-xs text-muted-foreground">
          {t("Created {created} · expires {expires}", { created: formatWhen(link.createdAt), expires: formatWhen(link.expiresAt) })}
          {link.lastUsedAt ? ` · ${t("last used {when}", { when: formatWhen(link.lastUsedAt) })}` : ` · ${t("not used yet")}`}
        </p>
      </div>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const r = await revokeReviewLink(projectId, link.id);
            if (r.error) toast.error(r.error);
            else toast(t("Link revoked. It stops working right away."));
          })
        }
      >
        {pending ? t("Revoking…") : t("Revoke")}
      </Button>
    </li>
  );
}

/** Owners and editors: period review links, and every active link (period or single post). */
export function ReviewLinks({ projectId, links }: { projectId: string; links: ActiveReviewLink[] }) {
  const t = useT();
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 px-5 py-4">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          {t("Send a client or co-founder a link to approve posts. No account needed. To share one post, use Share for review in the editor.")}
        </p>
        <PeriodLinkDialog projectId={projectId} />
      </div>
      {links.length ? (
        <>
          <p className="border-t px-5 pt-3 text-xs font-medium text-muted-foreground">{t("Active links")}</p>
          <ul className="divide-y">
            {links.map((l) => (
              <LinkRow key={l.id} projectId={projectId} link={l} />
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
