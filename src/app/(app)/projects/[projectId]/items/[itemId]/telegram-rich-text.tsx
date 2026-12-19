"use client";

import { Fragment, useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { parseBody, type InlineNode } from "@/lib/telegram-format";
import { cn } from "@/lib/utils";

// Renders a post body the way Telegram shows it, from the same tree that builds the Telegram entities
// (src/lib/telegram-format.ts), so the preview and the send can't disagree.

// Telegram highlights bare links, @handles and #tags on its own; the preview does the same.
const AUTO_LINK = /(https?:\/\/[^\s]+|@[A-Za-z][A-Za-z0-9_]{3,31}|#[\p{L}\p{N}_]+)/gu;

function Plain({ text, autoLink }: { text: string; autoLink: boolean }) {
  if (!autoLink) return <>{text}</>;
  const parts = text.split(AUTO_LINK);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="text-[#2481cc]">
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function Spoiler({ children }: { children: React.ReactNode }) {
  const t = useT();
  const [shown, setShown] = useState(false);
  return (
    <span
      role="button"
      tabIndex={0}
      title={shown ? undefined : t("Spoiler: click to reveal")}
      onClick={() => setShown((s) => !s)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setShown((s) => !s);
        }
      }}
      className={cn(
        "cursor-pointer rounded-sm transition-colors",
        shown ? "bg-[#e9eef3]" : "bg-[#c9d3dc] text-transparent [&_*]:text-transparent",
      )}
    >
      {children}
    </span>
  );
}

function Inline({ nodes, autoLink = true }: { nodes: InlineNode[]; autoLink?: boolean }) {
  const t = useT();
  return (
    <>
      {nodes.map((node, i) => {
        switch (node.type) {
          case "text":
            return node.unmatched ? (
              <span key={i} className="rounded-sm bg-[#fff4ee] text-[#b23d0c]" title={t("This mark isn't closed, so it goes out as text.")}>
                {node.text}
              </span>
            ) : (
              <Plain key={i} text={node.text} autoLink={autoLink} />
            );
          case "bold":
            return (
              <strong key={i} className="font-semibold">
                <Inline nodes={node.children} autoLink={autoLink} />
              </strong>
            );
          case "italic":
            return (
              <em key={i}>
                <Inline nodes={node.children} autoLink={autoLink} />
              </em>
            );
          case "strike":
            return (
              <s key={i}>
                <Inline nodes={node.children} autoLink={autoLink} />
              </s>
            );
          case "spoiler":
            return (
              <Spoiler key={i}>
                <Inline nodes={node.children} autoLink={autoLink} />
              </Spoiler>
            );
          case "link":
            return node.valid ? (
              <a key={i} href={node.url} target="_blank" rel="noreferrer noopener" className="text-[#2481cc] hover:underline">
                <Inline nodes={node.children} autoLink={false} />
              </a>
            ) : (
              <span key={i} className="rounded-sm bg-[#fff4ee] text-[#b23d0c]" title={t("Not a valid link: it goes out as plain text.")}>
                <Inline nodes={node.children} autoLink={false} />
              </span>
            );
        }
      })}
    </>
  );
}

/** The post body as Telegram renders it: marks, links, spoilers and quotes. */
export function TelegramRichText({ body, className }: { body: string; className?: string }) {
  const blocks = parseBody(body.trim());
  return (
    <div className={cn("text-[14.5px] leading-relaxed break-words whitespace-pre-wrap", className)}>
      {blocks.map((block, i) =>
        block.type === "paragraph" ? (
          // Paragraphs and quotes alternate, and a quote is a block of its own, so no extra newline here.
          <Fragment key={i}>
            <Inline nodes={block.children} />
          </Fragment>
        ) : (
          <blockquote
            key={i}
            className={cn(
              "my-1 rounded-md border-l-[3px] border-[#2481cc] bg-[#2481cc]/8 py-0.5 pr-2 pl-2",
              block.type === "expandable_quote" && "line-clamp-3",
            )}
          >
            <Inline nodes={block.children} />
          </blockquote>
        ),
      )}
    </div>
  );
}
