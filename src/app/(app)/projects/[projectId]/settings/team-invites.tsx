"use client";

import { UserPlusIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { formatWhen } from "@/components/collab/comments-panel";
import { linkFor, ShareLink } from "@/components/collab/share-link";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createInvite, revokeInvite } from "./invite-actions";

export type PendingInvite = { id: string; role: "editor" | "reviewer"; createdAt: string; expiresAt: string };

const ROLE_OPTIONS = [
  { value: "editor", label: "Editor", description: "Writes, plans, connects channels" },
  { value: "reviewer", label: "Reviewer", description: "Approves or sends back" },
];
const EXPIRY_OPTIONS = [
  { value: "1", label: "24 hours" },
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
];

function InviteDialog({ projectId, brandName }: { projectId: string; brandName: string }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState("editor");
  const [days, setDays] = useState("7");
  const [url, setUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <UserPlusIcon />
        Invite someone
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
            <DialogTitle>Invite someone to {brandName}</DialogTitle>
            <DialogDescription>
              Send the link to one person. It works once, and they sign in or create an account to join.
            </DialogDescription>
          </DialogHeader>
          {url ? (
            <ShareLink url={url} text={`Join ${brandName} on Postbrain`} />
          ) : (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  setError(undefined);
                  const r = await createInvite(projectId, role, Number(days));
                  if (r.error !== undefined) setError(r.error);
                  else setUrl(linkFor("join", r.token));
                });
              }}
            >
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Role
                <SelectField aria-label="Role" value={role} onValueChange={setRole} options={ROLE_OPTIONS} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Link works for
                <SelectField aria-label="Link works for" value={days} onValueChange={setDays} options={EXPIRY_OPTIONS} />
              </label>
              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={pending}>
                {pending ? "Creating…" : "Create invite link"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function InviteRow({ projectId, invite }: { projectId: string; invite: PendingInvite }) {
  const [pending, startTransition] = useTransition();
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{invite.role === "editor" ? "Editor" : "Reviewer"} invite</p>
        <p className="text-xs text-muted-foreground">
          Created {formatWhen(invite.createdAt)} · expires {formatWhen(invite.expiresAt)}
        </p>
      </div>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const r = await revokeInvite(projectId, invite.id);
            if (r.error) toast.error(r.error);
            else toast("Invite revoked");
          })
        }
      >
        {pending ? "Revoking…" : "Revoke"}
      </Button>
    </li>
  );
}

/** Owner-only: create invite links and manage pending ones. */
export function TeamInvites({ projectId, brandName, invites }: { projectId: string; brandName: string; invites: PendingInvite[] }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 px-5 py-4">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          Add a teammate or freelancer with a one-time link. Share it in Telegram.
        </p>
        <InviteDialog projectId={projectId} brandName={brandName} />
      </div>
      {invites.length ? (
        <>
          <p className="border-t px-5 pt-3 text-xs font-medium text-muted-foreground">Pending invites</p>
          <ul className="divide-y">
            {invites.map((i) => (
              <InviteRow key={i.id} projectId={projectId} invite={i} />
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
