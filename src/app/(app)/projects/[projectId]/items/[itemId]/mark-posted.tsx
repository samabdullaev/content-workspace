"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLATFORMS } from "@/lib/constants";
import { PLATFORM_COMPOSE_URLS, publishedUrlProblem, type Platform } from "@/lib/platform-specs";
import type { T } from "@/lib/i18n/translate";
import { toPlain } from "@/lib/telegram-format";
import { markPosted } from "./actions";

/** Copies the post as plain text (links kept as "label (url)") for platforms without formatting. */
export function copyPlain(body: string, platform: Platform, t: T) {
  return navigator.clipboard.writeText(toPlain(body, { withLinks: true })).then(
    () => toast.success(t("Copied. Paste it into {platform}.", { platform: PLATFORMS[platform].label })),
    () => toast.error(t("Couldn't copy. Select the text and copy it by hand.")),
  );
}

/**
 * "Copy & open" then "Paste the link → Mark as posted" for platforms Postbrain can't post to.
 * The server checks role, status and that the link is on the platform's site (actions.ts markPosted).
 */
export function MarkPosted({
  projectId,
  itemId,
  platform,
  body,
  canEdit,
  flush,
}: {
  projectId: string;
  itemId: string;
  platform: Platform;
  body: string;
  canEdit: boolean;
  flush: () => Promise<boolean>;
}) {
  const t = useT();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const label = PLATFORMS[platform].label;
  const compose = PLATFORM_COMPOSE_URLS[platform];

  function copyAndOpen() {
    // Start the copy and the new tab in the same click, so neither is blocked as a popup.
    void copyPlain(body, platform, t);
    if (compose) window.open(compose, "_blank", "noopener,noreferrer");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = url.trim();
    const problem = publishedUrlProblem(platform, trimmed);
    if (problem) {
      setError(t(problem));
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      if (!(await flush())) {
        setError(t("Your text isn't saved yet. Press Retry next to the save status."));
        return;
      }
      const result = await markPosted(projectId, itemId, trimmed);
      if (result.error) setError(result.error);
      else toast.success(t("Marked as posted on {platform}. It now counts in Results.", { platform: label }));
    } catch (err) {
      console.error("mark posted failed:", err);
      setError(t("Something went wrong. Try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-label={t("Post on {platform}", { platform: label })} className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{t("Post it on {platform}", { platform: label })}</h3>
          <p className="text-xs text-muted-foreground">
            {t("1. Copy the text and open {platform}. 2. Paste and post. 3. Paste the live post's link below.", { platform: label })}
          </p>
        </div>
        <Button type="button" variant="outline" onClick={copyAndOpen}>
          {compose ? t("Copy & open {platform}", { platform: label }) : t("Copy text")}
        </Button>
      </div>
      {canEdit ? (
        <form onSubmit={submit} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <Input
            aria-label={t("Link to the live {platform} post", { platform: label })}
            placeholder={platform === "youtube" ? "https://youtu.be/…" : platform === "linkedin" ? "https://www.linkedin.com/posts/…" : "https://…"}
            inputMode="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError(undefined);
            }}
            className="min-w-0 flex-1"
          />
          <Button type="submit" disabled={pending || !url.trim()}>
            {pending ? t("Saving…") : t("Mark as posted")}
          </Button>
        </form>
      ) : (
        <p className="text-xs text-muted-foreground">{t("Owners and editors mark posts as posted.")}</p>
      )}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
