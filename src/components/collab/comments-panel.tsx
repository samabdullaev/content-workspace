"use client";

import { AtSignIcon, Trash2Icon } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";
import { addComment, deleteComment, listComments, type CommentView, type Mentionable } from "./actions";

export function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function CommentItem({ comment, onDelete }: { comment: CommentView; onDelete: () => void }) {
  const t = useT();
  const who = comment.guestName
    ? t("{name} (via review link)", { name: comment.guestName })
    : comment.mine
      ? t("You")
      : (comment.authorName ?? t("Former member"));
  return (
    <li className="group flex flex-col gap-1 rounded-xl border bg-card px-3 py-2.5">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{who}</span>
        <span>{formatWhen(comment.createdAt)}</span>
        {comment.kind === "changes_requested" ? (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">{t("Changes requested")}</span>
        ) : null}
        {comment.mine ? (
          <Button
            size="icon-xs"
            variant="ghost"
            className="ml-auto opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            aria-label={t("Delete comment")}
            onClick={onDelete}
          >
            <Trash2Icon />
          </Button>
        ) : null}
      </div>
      <p className="text-sm break-words whitespace-pre-wrap">{comment.body}</p>
    </li>
  );
}

/** Comments on one post, oldest first. Members post as themselves; guest feedback comes from review links. */
export function CommentsPanel({ projectId, itemId, className }: { projectId: string; itemId: string; className?: string }) {
  const t = useT();
  const [comments, setComments] = useState<CommentView[]>();
  const [team, setTeam] = useState<Mentionable[]>([]);
  const [loadError, setLoadError] = useState<string>();
  const [body, setBody] = useState("");
  const [mentions, setMentions] = useState<Mentionable[]>([]);
  const [pending, startTransition] = useTransition();
  const textRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    const r = await listComments(projectId, itemId);
    if (r.error !== undefined) setLoadError(r.error);
    else {
      setLoadError(undefined);
      setComments(r.comments);
      setTeam(r.team);
    }
  }, [projectId, itemId]);

  useEffect(() => {
    let live = true;
    listComments(projectId, itemId).then((r) => {
      if (!live) return;
      if (r.error !== undefined) setLoadError(r.error);
      else {
        setComments(r.comments);
        setTeam(r.team);
      }
    });
    return () => {
      live = false;
    };
  }, [projectId, itemId]);

  const mention = (m: Mentionable) => {
    setBody((b) => `${b}${b && !b.endsWith(" ") ? " " : ""}@${m.name} `);
    setMentions((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));
    textRef.current?.focus();
  };

  const submit = () =>
    startTransition(async () => {
      const r = await addComment(projectId, itemId, { body, mentions: mentions.map((m) => m.id) });
      if (r.error) {
        toast.error(r.error);
        return;
      }
      setBody("");
      setMentions([]);
      await load();
    });

  return (
    <section aria-label={t("Comments")} className={cn("flex flex-col gap-3", className)}>
      {loadError ? (
        <p role="alert" className="text-sm text-destructive">
          {loadError}
        </p>
      ) : comments === undefined ? (
        <p className="text-sm text-muted-foreground">{t("Loading comments…")}</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("No comments yet. Feedback from your team and review links shows up here.")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {comments.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              onDelete={() =>
                startTransition(async () => {
                  const r = await deleteComment(projectId, c.id);
                  if (r.error) toast.error(r.error);
                  await load();
                })
              }
            />
          ))}
        </ul>
      )}
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim()) submit();
        }}
      >
        <Textarea
          ref={textRef}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && body.trim()) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={t("Add a comment…")}
          aria-label={t("Comment")}
          maxLength={2000}
          rows={3}
        />
        <div className="flex items-center gap-2">
          {team.length ? (
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button type="button" size="sm" variant="ghost" aria-label={t("Mention someone")} />}>
                <AtSignIcon />
                {t("Mention")}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                {team.map((m) => (
                  <DropdownMenuItem key={m.id} onClick={() => mention(m)}>
                    {m.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          <Button type="submit" size="sm" className="ml-auto" disabled={pending || !body.trim()}>
            {pending ? t("Posting…") : t("Comment")}
          </Button>
        </div>
      </form>
    </section>
  );
}
