"use client";

import { Share2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { SelectField } from "@/components/app/controls/select-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useT } from "@/components/i18n/i18n-provider";
import { createReviewLink } from "./actions";
import { linkFor, ShareLink } from "./share-link";

export const REVIEW_LINK_EXPIRY_OPTIONS = [
  { value: "3", label: "3 days" },
  { value: "7", label: "7 days", description: "Recommended" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
];

/**
 * "Share for review" for one post: a no-login link the client can open to approve or request
 * changes. Only owners and editors can create links (the database checks it too), so pass
 * `canShare` from the viewer's role to hide the button for reviewers.
 */
export function ShareForReviewButton({
  projectId,
  itemId,
  canShare = true,
  className,
}: {
  projectId: string;
  itemId: string;
  canShare?: boolean;
  className?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState("7");
  const [url, setUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  if (!canShare) return null;

  return (
    <>
      <Button variant="outline" size="sm" className={className} onClick={() => setOpen(true)}>
        <Share2Icon />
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
            <DialogTitle>{t("Share this post for review")}</DialogTitle>
            <DialogDescription>
              {t(
                "Anyone with the link can read this post and, while it's in review, approve it or ask for changes. No account needed. They never see your brand brain, rules or team.",
              )}
            </DialogDescription>
          </DialogHeader>
          {url ? (
            <ShareLink url={url} text={t("Please review this post")} />
          ) : (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  setError(undefined);
                  const r = await createReviewLink(projectId, { itemId }, Number(days));
                  if (r.error !== undefined) setError(r.error);
                  else setUrl(linkFor("review", r.token));
                });
              }}
            >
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
              <Button type="submit" disabled={pending}>
                {pending ? t("Creating…") : t("Create link")}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
