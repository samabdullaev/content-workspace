"use client";

import { MoreHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Radio } from "@base-ui/react/radio";
import { SelectField } from "@/components/app/controls/select-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { RadioGroup } from "@/components/ui/radio-group";
import { LANGUAGE_LABELS, PROJECT_TYPE_LABELS } from "@/lib/constants";
import { INDUSTRY_LABELS, isIndustry, optionsOf } from "@/lib/profile-options";
import { setProjectIndustry } from "../../actions";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import {
  deleteProject,
  removeMember,
  renameProject,
  setMemberRole,
  setProjectType,
} from "./actions";
import { ReviewLinks, type ActiveReviewLink } from "./review-links";
import { AutopilotSettings, type AutopilotSettingsData } from "./autopilot-settings";
import { TeamInvites, type PendingInvite } from "./team-invites";

type Enums = Database["public"]["Enums"];
type Project = { id: string; name: string; type: Enums["project_type"]; industry: string | null };
type Member = {
  userId: string;
  role: Enums["member_role"];
  name: string | null;
};

const TYPE_HINTS: Record<Enums["project_type"], string> = {
  personal: "Your own voice: lessons, opinions, behind the scenes",
  startup: "Launches, product updates, customer stories",
  community: "Events, recaps, member spotlights",
  other: "Anything else with a regular audience",
};

const ROLE_HINTS: Record<Enums["member_role"], string> = {
  owner: "Full access, manages the team",
  editor: "Writes, plans, connects channels",
  reviewer: "Approves or sends back",
};

const ROLE_LABELS: Record<Enums["member_role"], string> = {
  owner: "Owner",
  editor: "Editor",
  reviewer: "Reviewer",
};

function Section({
  id,
  title,
  description,
  children,
  danger,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-6 rounded-2xl border bg-card",
        danger && "border-destructive/40",
      )}
      aria-labelledby={`${id}-title`}
    >
      <div className="border-b px-5 py-4">
        <h2
          id={`${id}-title`}
          className={cn(
            "font-heading text-base font-semibold",
            danger && "text-destructive",
          )}
        >
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="divide-y">{children}</div>
    </section>
  );
}

function Row({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-3 px-5 py-4 md:grid-cols-[200px_minmax(0,1fr)] md:gap-6">
      <div>
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </label>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function NameRow({ project, canEdit }: { project: Project; canEdit: boolean }) {
  const [value, setValue] = useState(project.name);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const changed = value.trim() !== project.name;
  const save = () =>
    startTransition(async () => {
      setError(undefined);
      const r = await renameProject(project.id, value);
      if (r.error) setError(r.error);
      else
        toast.success("Saved", {
          description: `The brand is now ${value.trim()}.`,
        });
    });
  return (
    <Row
      label="Brand name"
      hint="1–80 characters. Shown in the sidebar and to your team."
      htmlFor="s-name"
    >
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (changed) save();
        }}
      >
        <Input
          id="s-name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={80}
          disabled={!canEdit}
          className="max-w-sm flex-1"
        />
        {changed && canEdit ? (
          <>
            <Button type="submit" disabled={pending || !value.trim()}>
              {pending ? "Saving…" : "Save"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setValue(project.name)}
            >
              Reset
            </Button>
          </>
        ) : null}
      </form>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </Row>
  );
}

function TypeRow({ project, canEdit }: { project: Project; canEdit: boolean }) {
  const [value, setValue] = useState(project.type);
  const [pending, startTransition] = useTransition();
  const changed = value !== project.type;
  return (
    <Row
      label="Brand type"
      hint="Shapes suggestions for rubrics and campaigns."
    >
      <RadioGroup
        value={value}
        onValueChange={(v) => setValue(v as Project["type"])}
        disabled={!canEdit}
        aria-label="Brand type"
        className="grid gap-2 sm:grid-cols-2"
      >
        {(Object.keys(PROJECT_TYPE_LABELS) as Project["type"][]).map((t) => (
          <Radio.Root
            key={t}
            value={t}
            className={cn(
              "flex cursor-pointer flex-col items-start gap-0.5 rounded-xl border bg-card p-3 text-left outline-none hover:border-foreground/25",
              "focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-foreground data-checked:ring-1 data-checked:ring-foreground data-disabled:cursor-default data-disabled:opacity-70",
            )}
          >
            <span className="text-sm font-medium">
              {PROJECT_TYPE_LABELS[t]}
            </span>
            <span className="text-xs text-muted-foreground">
              {TYPE_HINTS[t]}
            </span>
          </Radio.Root>
        ))}
      </RadioGroup>
      {changed && canEdit ? (
        <div className="mt-3 flex gap-2">
          <Button
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await setProjectType(project.id, value);
                if (r.error) toast.error(r.error);
                else
                  toast.success("Saved", {
                    description: `Brand type: ${PROJECT_TYPE_LABELS[value]}.`,
                  });
              })
            }
          >
            {pending ? "Saving…" : "Save"}
          </Button>
          <Button variant="ghost" onClick={() => setValue(project.type)}>
            Reset
          </Button>
        </div>
      ) : null}
    </Row>
  );
}

function IndustryRow({ project, canEdit }: { project: Project; canEdit: boolean }) {
  const saved = project.industry ?? "";
  const [value, setValue] = useState(saved);
  const [pending, startTransition] = useTransition();
  const changed = value !== saved;
  return (
    <Row label="Industry" hint="Optional. Used in market research and rubric ideas." htmlFor="s-industry">
      <div className="flex flex-wrap gap-2">
        <SelectField
          id="s-industry"
          options={optionsOf(INDUSTRY_LABELS)}
          value={value}
          onValueChange={setValue}
          placeholder="Not set"
          disabled={!canEdit}
          className="max-w-sm flex-1"
        />
        {changed && canEdit ? (
          <>
            <Button
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const r = await setProjectIndustry(project.id, value);
                  if (r.error) toast.error(r.error);
                  else
                    toast.success("Saved", {
                      description: isIndustry(value) ? `Industry: ${INDUSTRY_LABELS[value]}.` : "Industry cleared.",
                    });
                })
              }
            >
              {pending ? "Saving…" : "Save"}
            </Button>
            <Button variant="ghost" onClick={() => setValue(saved)}>
              Reset
            </Button>
          </>
        ) : null}
      </div>
    </Row>
  );
}

function initials(name: string | null) {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

function MemberRow({
  projectId,
  member,
  isMe,
  isOwner,
}: {
  projectId: string;
  member: Member;
  isMe: boolean;
  isOwner: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const name = member.name ?? "Unnamed member";
  const manageable = isOwner && !isMe && member.role !== "owner";
  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-3 px-5 py-3",
        pending && "opacity-60",
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold"
      >
        {initials(member.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {name}{" "}
          {isMe ? (
            <span className="text-xs font-normal text-muted-foreground">
              (you)
            </span>
          ) : null}
        </p>
        <p className="text-xs text-muted-foreground">
          {ROLE_HINTS[member.role]}
        </p>
      </div>
      {manageable ? (
        <>
          <SelectField
            aria-label={`Role for ${name}`}
            value={member.role}
            disabled={pending}
            onValueChange={(role) =>
              startTransition(async () => {
                const r = await setMemberRole(projectId, member.userId, role);
                if (r.error) toast.error(r.error);
                else
                  toast.success("Saved", {
                    description: `${name} is now ${ROLE_LABELS[role as Member["role"]]}.`,
                  });
              })
            }
            options={(["editor", "reviewer"] as const).map((r) => ({
              value: r,
              label: ROLE_LABELS[r],
              description: ROLE_HINTS[r],
            }))}
            className="w-36"
          />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="text-muted-foreground"
                  aria-label={`More for ${name}`}
                />
              }
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setConfirming(true)}
              >
                Remove from brand
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <AlertDialog open={confirming} onOpenChange={setConfirming}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  They lose access to this brand right away. Their posts stay.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const r = await removeMember(projectId, member.userId);
                      if (r.error) toast.error(r.error);
                      else {
                        setConfirming(false);
                        toast(`Removed ${name}`);
                      }
                    })
                  }
                >
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : (
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
          {ROLE_LABELS[member.role]}
        </span>
      )}
    </li>
  );
}

function DeleteBrand({ project }: { project: Project }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const matches = typed.trim() === project.name;
  return (
    <div className="flex flex-wrap items-center gap-4 px-5 py-4">
      <p className="min-w-0 flex-1 text-sm text-muted-foreground">
        Delete this brand. Removes its brain, rubrics, channels, campaigns and
        posts. Scheduled posts won&apos;t go out. This can&apos;t be undone.
      </p>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Delete brand
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) {
            setTyped("");
            setError(undefined);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {project.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Everything in this brand is deleted for the whole team. Type the
              brand name to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!matches) return;
              startTransition(async () => {
                setError(undefined);
                const r = await deleteProject(project.id, typed);
                // On success the server redirects to /projects.
                if (r?.error) setError(r.error);
              });
            }}
          >
            <Input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={project.name}
              aria-label="Brand name"
              autoComplete="off"
              autoFocus
            />
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <AlertDialogFooter className="mt-2">
              <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
              <AlertDialogAction
                type="submit"
                variant="destructive"
                disabled={!matches || pending}
              >
                {pending ? "Deleting…" : "Delete forever"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function SettingsView({
  project,
  members,
  languages,
  userId,
  myRole,
  invites,
  reviewLinks,
  autopilot,
}: {
  project: Project;
  members: Member[];
  languages: Enums["content_language"][];
  userId: string;
  myRole: Enums["member_role"];
  invites: PendingInvite[];
  reviewLinks: ActiveReviewLink[];
  autopilot: AutopilotSettingsData;
}) {
  const canEdit = myRole === "owner" || myRole === "editor";
  const isOwner = myRole === "owner";
  const nav = [
    { id: "general", label: "General" },
    { id: "team", label: "Team" },
    { id: "autopilot", label: "Autopilot" },
    ...(canEdit ? [{ id: "review", label: "Client review" }] : []),
    ...(isOwner ? [{ id: "danger", label: "Danger zone" }] : []),
  ];
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav
        aria-label="Settings sections"
        className="flex flex-wrap gap-1.5 lg:sticky lg:top-6 lg:flex-col lg:gap-0.5"
      >
        {nav.map((n) => (
          <a
            key={n.id}
            href={`#${n.id}`}
            className="rounded-full border bg-card px-3 py-1 text-sm text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground lg:rounded-lg lg:border-transparent lg:bg-transparent lg:px-3 lg:py-2"
          >
            {n.label}
          </a>
        ))}
      </nav>
      <div className="flex min-w-0 flex-col gap-5">
        <Section
          id="general"
          title="General"
          description={
            canEdit ? undefined : "Only owners and editors can change these."
          }
        >
          <NameRow project={project} canEdit={canEdit} />
          <TypeRow project={project} canEdit={canEdit} />
          <IndustryRow project={project} canEdit={canEdit} />
          <Row label="Languages" hint="What posts are written in.">
            <div className="flex flex-wrap items-center gap-2">
              {languages.length ? (
                languages.map((l) => (
                  <span
                    key={l}
                    className="rounded-full bg-muted px-2.5 py-0.5 text-xs"
                  >
                    {LANGUAGE_LABELS[l]}
                  </span>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">
                  Not set yet
                </span>
              )}
              <Link
                href={`/projects/${project.id}/brain`}
                className="text-sm font-medium underline-offset-2 hover:underline"
              >
                Edit in Brand brain →
              </Link>
            </div>
          </Row>
        </Section>

        <Section
          id="team"
          title="Team"
          description={`${members.length} ${members.length === 1 ? "person has" : "people have"} access to this brand.`}
        >
          <ul className="divide-y">
            {members.map((m) => (
              <MemberRow
                key={m.userId}
                projectId={project.id}
                member={m}
                isMe={m.userId === userId}
                isOwner={isOwner}
              />
            ))}
          </ul>
          {isOwner ? (
            <TeamInvites
              projectId={project.id}
              brandName={project.name}
              invites={invites}
            />
          ) : (
            <p className="px-5 py-3 text-xs text-muted-foreground">
              Only the owner can invite people.
            </p>
          )}
        </Section>

        <Section
          id="autopilot"
          title="Autopilot"
          description={
            canEdit
              ? "Postbrain plans, drafts and learns for this brand every week. You review; it never publishes."
              : "Only owners and editors can change Autopilot."
          }
        >
          <AutopilotSettings projectId={project.id} data={autopilot} canEdit={canEdit} />
        </Section>

        {canEdit ? (
          <Section
            id="review"
            title="Client review"
            description="No-login links for clients to approve posts."
          >
            <ReviewLinks projectId={project.id} links={reviewLinks} />
          </Section>
        ) : null}

        {isOwner ? (
          <Section id="danger" title="Danger zone" danger>
            <DeleteBrand project={project} />
          </Section>
        ) : null}
      </div>
    </div>
  );
}
