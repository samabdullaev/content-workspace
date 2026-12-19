"use client";

import { CheckIcon, MessageSquareIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { decide } from "./actions";

const NAME_KEY = "postbrain.reviewer-name";

export type ReviewItem = {
  id: string;
  title: string;
  status: "in_review" | "approved" | "scheduled" | "published";
  preview: React.ReactNode;
  dateLabel: string;
};

const STATUS_LABEL: Record<ReviewItem["status"], { text: string; className: string }> = {
  in_review: { text: "Waiting for you", className: "bg-amber-100 text-amber-900" },
  approved: { text: "Approved", className: "bg-emerald-100 text-emerald-900" },
  scheduled: { text: "Scheduled", className: "bg-sky-100 text-sky-900" },
  published: { text: "Published", className: "bg-muted text-muted-foreground" },
};

function ItemCard({ item, token, name, needName }: { item: ReviewItem; token: string; name: string; needName: () => boolean }) {
  const router = useRouter();
  const t = useT();
  const [asking, setAsking] = useState(false);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const status = STATUS_LABEL[item.status];

  const act = (decision: "approve" | "request_changes") => {
    if (needName()) return;
    startTransition(async () => {
      setError(undefined);
      const r = await decide({ token, itemId: item.id, decision, guestName: name, comment: decision === "approve" ? "" : comment });
      if (r.error) {
        setError(r.error);
        return;
      }
      toast.success(t(r.ok === "approved" ? "Approved. Thank you!" : "Sent back with your comment. The team will update it."));
      setAsking(false);
      setComment("");
      router.refresh();
    });
  };

  return (
    <article className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 flex-1 font-heading text-base font-semibold">{item.title}</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>{t(status.text)}</span>
      </header>
      <p className="text-xs text-muted-foreground">{item.dateLabel}</p>
      {item.preview}
      {item.status === "in_review" ? (
        asking ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              act("request_changes");
            }}
          >
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t("What should change?")}
              aria-label={t("What should change?")}
              maxLength={2000}
              rows={3}
              autoFocus
            />
            <div className="flex gap-2">
              <Button type="submit" disabled={pending || !comment.trim()}>
                {t(pending ? "Sending…" : "Send to the team")}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setAsking(false)}>
                {t("Cancel")}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button disabled={pending} onClick={() => act("approve")}>
              <CheckIcon />
              {t(pending ? "Saving…" : "Approve")}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => setAsking(true)}>
              <MessageSquareIcon />
              {t("Request changes")}
            </Button>
          </div>
        )
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </article>
  );
}

/** Guest name is asked once and kept in this browser only (localStorage). */
export function ReviewItems({ token, items }: { token: string; items: ReviewItem[] }) {
  const t = useT();
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState(false);

  useEffect(() => {
    // Read after mount: localStorage doesn't exist during server rendering.
    const saved = window.localStorage.getItem(NAME_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    if (saved) setName(saved);
  }, []);

  const needName = () => {
    if (name.trim()) return false;
    setNameError(true);
    document.getElementById("guest-name")?.focus();
    return true;
  };
  const anyWaiting = items.some((i) => i.status === "in_review");

  return (
    <div className="flex flex-col gap-4">
      {anyWaiting ? (
        <div className="flex flex-col gap-1.5 rounded-2xl border bg-card p-4">
          <label htmlFor="guest-name" className="text-sm font-medium">
            {t("Your name")}
          </label>
          <Input
            id="guest-name"
            value={name}
            maxLength={60}
            autoComplete="name"
            placeholder={t("So the team knows who approved")}
            aria-invalid={nameError || undefined}
            onChange={(e) => {
              setName(e.target.value);
              setNameError(false);
              window.localStorage.setItem(NAME_KEY, e.target.value.trim());
            }}
          />
          {nameError ? (
            <p role="alert" className="text-sm text-destructive">
              {t("Enter your name first.")}
            </p>
          ) : null}
        </div>
      ) : null}
      {items.map((item) => (
        <ItemCard key={item.id} item={item} token={token} name={name.trim()} needName={needName} />
      ))}
    </div>
  );
}
