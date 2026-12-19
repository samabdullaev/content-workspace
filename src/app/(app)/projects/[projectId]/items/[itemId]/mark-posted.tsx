"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLATFORMS } from "@/lib/constants";
import { PLATFORM_COMPOSE_URLS, publishedUrlProblem, type Platform } from "@/lib/platform-specs";
import { toPlain } from "@/lib/telegram-format";
import { markPosted } from "./actions";

/** Copies the post as plain text (links kept as "label (url)") for platforms without formatting. */
export function copyPlain(body: string, platform: Platform) {
  return navigator.clipboard.writeText(toPlain(body, { withLinks: true })).then(
    () => toast.success(`Copied. Paste it into ${PLATFORMS[platform].label}.`),
    () => toast.error("Couldn't copy. Select the text and copy it by hand."),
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
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const label = PLATFORMS[platform].label;
  const compose = PLATFORM_COMPOSE_URLS[platform];

  function copyAndOpen() {
    // Start the copy and the new tab in the same click, so neither is blocked as a popup.
    void copyPlain(body, platform);
    if (compose) window.open(compose, "_blank", "noopener,noreferrer");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = url.trim();
    const problem = publishedUrlProblem(platform, trimmed);
    if (problem) {
      setError(problem);
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      if (!(await flush())) {
        setError("Your text isn't saved yet. Press Retry next to the save status.");
        return;
      }
      const result = await markPosted(projectId, itemId, trimmed);
      if (result.error) setError(result.error);
      else toast.success(`Marked as posted on ${label}. It now counts in Results.`);
    } catch (err) {
      console.error("mark posted failed:", err);
      setError("Something went wrong. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-label={`Post on ${label}`} className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">Post it on {label}</h3>
          <p className="text-xs text-muted-foreground">
            1. Copy the text and open {label}. 2. Paste and post. 3. Paste the live post&apos;s link below.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={copyAndOpen}>
          {compose ? `Copy & open ${label}` : "Copy text"}
        </Button>
      </div>
      {canEdit ? (
        <form onSubmit={submit} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <Input
            aria-label={`Link to the live ${label} post`}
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
            {pending ? "Saving…" : "Mark as posted"}
          </Button>
        </form>
      ) : (
        <p className="text-xs text-muted-foreground">Owners and editors mark posts as posted.</p>
      )}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
