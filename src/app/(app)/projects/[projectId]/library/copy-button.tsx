"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      toast.error(t("Couldn't copy. Select the text and copy it by hand."));
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={copy} aria-label={t("Copy {name}", { name: label })}>
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? t("Copied") : t("Copy")}
    </Button>
  );
}
