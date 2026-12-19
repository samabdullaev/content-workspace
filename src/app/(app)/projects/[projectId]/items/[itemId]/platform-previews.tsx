"use client";

import { GlobeIcon, MessageSquareIcon, Repeat2Icon, SendIcon, ThumbsUpIcon } from "lucide-react";
import { useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { LINKEDIN_HOOK_MAX, type YoutubeFields } from "@/lib/platform-specs";
import { toPlain } from "@/lib/telegram-format";

// Approximate previews for platforms posted by hand (features-scheduling.md #6). Not pixel-exact,
// labelled as such. Text is the plain version that gets copied (links as "label (url)").

function Approximate() {
  const t = useT();
  return <p className="mt-2 text-[11px] text-muted-foreground">{t("Approximate preview")}</p>;
}

/** Where LinkedIn cuts the post: about 210 characters, or after the third line if that comes first. */
export function linkedinCut(text: string): number | null {
  const lines = text.split("\n");
  const byLines = lines.length > 3 ? lines.slice(0, 3).join("\n").length : Infinity;
  const limit = Math.min(LINKEDIN_HOOK_MAX, byLines);
  if (text.length <= limit) return null;
  const space = text.lastIndexOf(" ", limit);
  return space > limit * 0.6 ? space : limit;
}

const LINKEDIN_ACTIONS = [
  { Icon: ThumbsUpIcon, label: "Like" },
  { Icon: MessageSquareIcon, label: "Comment" },
  { Icon: Repeat2Icon, label: "Repost" },
  { Icon: SendIcon, label: "Send" },
];

export function LinkedinPreview({ name, body }: { name: string; body: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const text = toPlain(body, { withLinks: true });
  const cut = linkedinCut(text);
  return (
    <div>
      <article aria-label={t("{platform} preview", { platform: "LinkedIn" })} className="rounded-lg border bg-white text-[#191919] shadow-[0_0_0_1px_rgba(0,0,0,0.04)]">
        <header className="flex items-center gap-2 px-4 pt-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-[#dce6f1] text-lg font-semibold text-[#0a66c2]">
            {name.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{name}</span>
            <span className="flex items-center gap-1 text-xs text-[#666]">
              Now · <GlobeIcon className="size-3" aria-label={t("Public")} />
            </span>
          </span>
        </header>
        <div className="px-4 pt-2 pb-3 text-sm leading-[1.45] break-words whitespace-pre-wrap">
          {cut === null || open ? (
            text
          ) : (
            <>
              {text.slice(0, cut).trimEnd()}
              <button type="button" onClick={() => setOpen(true)} className="cursor-pointer text-[#666] hover:text-[#0a66c2] hover:underline">
                …see more
              </button>
            </>
          )}
        </div>
        <footer className="flex justify-around border-t px-2 py-1 text-xs font-semibold text-[#666]">
          {LINKEDIN_ACTIONS.map(({ Icon, label }) => (
            <span key={label} className="flex items-center gap-1.5 px-2 py-2">
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </span>
          ))}
        </footer>
      </article>
      <Approximate />
    </div>
  );
}

export function YoutubePreview({ channelName, body, fields }: { channelName: string; body: string; fields: YoutubeFields }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const text = toPlain(body, { withLinks: true });
  const brief = fields.thumbnail_brief;
  return (
    <div>
      <article aria-label={t("{platform} preview", { platform: "YouTube" })} className="flex flex-col gap-3 rounded-xl border bg-white p-3 text-[#0f0f0f]">
        <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-[repeating-linear-gradient(135deg,#f2f2f2_0_12px,#e9e9e9_12px_24px)] p-4 text-center">
          {brief.text.trim() ? (
            <span className="max-w-[80%] text-2xl leading-tight font-black tracking-tight uppercase">{brief.text}</span>
          ) : (
            <span className="text-xs text-[#606060]">{t("Thumbnail:")} {brief.subject.trim() || t("no brief yet")}</span>
          )}
          <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1 text-[11px] font-medium text-white">0:00</span>
        </div>
        <h4 className="line-clamp-2 text-base leading-snug font-semibold">{fields.title.trim() || t("Video title")}</h4>
        <div className="flex items-center gap-2 text-sm">
          <span className="flex size-8 items-center justify-center rounded-full bg-[#ff0033] text-xs font-bold text-white">
            {channelName.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <span className="font-medium">{channelName}</span>
        </div>
        <div className="rounded-xl bg-[#f2f2f2] p-3 text-sm">
          <p className="font-semibold">0 views · Just now</p>
          <p className={open ? "break-words whitespace-pre-wrap" : "line-clamp-2 break-words whitespace-pre-wrap"}>{text || t("Description")}</p>
          {text.split("\n").length > 2 || text.length > 160 ? (
            <button type="button" onClick={() => setOpen((o) => !o)} className="mt-1 cursor-pointer font-semibold">
              {open ? "Show less" : "…more"}
            </button>
          ) : null}
        </div>
      </article>
      <Approximate />
    </div>
  );
}
