"use client";

import { CheckIcon, CopyIcon, SendIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/components/i18n/i18n-provider";

/** Absolute URL for a token path, built in the browser so it matches the domain the user is on. */
export function linkFor(path: "join" | "review", token: string) {
  return `${window.location.origin}/${path}/${token}`;
}

/** A freshly created secret link: shown once, with Copy and Share to Telegram. */
export function ShareLink({ url, text, note }: { url: string; text: string; note?: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const telegram = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input readOnly value={url} aria-label={t("Link")} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              toast.success(t("Link copied"));
            } catch {
              toast.error(t("Couldn't copy. Select the link and copy it by hand."));
            }
          }}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? t("Copied") : t("Copy")}
        </Button>
      </div>
      <Button
        render={<a href={telegram} target="_blank" rel="noopener noreferrer" />}
        nativeButton={false}
        className="bg-[#2481cc] text-white hover:bg-[#1f6fae]"
      >
        <SendIcon />
        {t("Share to Telegram")}
      </Button>
      <p className="text-xs text-muted-foreground">
        {note ?? t("This link is shown only once. Lost it? Revoke it and create a new one.")}
      </p>
    </div>
  );
}
