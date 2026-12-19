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
import { useT } from "@/components/i18n/i18n-provider";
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
  business: "Services or products: your work, how you work, clients",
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
  const t = useT();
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
          {t(title)}
        </h2>
        {description ? (
          <p className="text-sm text-muted-foreground">{t(description)}</p>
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
  const t = useT();
  return (
    <div className="grid gap-3 px-5 py-4 md:grid-cols-[200px_minmax(0,1fr)] md:gap-6">
      <div>
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {t(label)}
        </label>
        {hint ? <p className="text-xs text-muted-foreground">{t(hint)}</p> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function NameRow({ project, canEdit }: { project: Project; canEdit: boolean }) {
  const t = useT();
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
        toast.success(t("Saved"), {
          description: t("The brand is now {name}.", { name: value.trim() }),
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
              {pending ? t("Saving…") : t("Save")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setValue(project.name)}
            >
              {t("Reset")}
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
  const t = useT();
  const [value, setValue] = useState(project.type);
  const [pending, startTransition] = useTransition();
  const changed = value !== project.type;
  return (
    <Row
      label="Brand type"
      hint="Shapes suggestions for pillars and campaigns."
    >
      <RadioGroup
        value={value}
        onValueChange={(v) => setValue(v as Project["type"])}
        disabled={!canEdit}
        aria-label={t("Brand type")}
        className="grid gap-2 sm:grid-cols-2"
      >
        {(Object.keys(PROJECT_TYPE_LABELS) as Project["type"][]).map((type) => (
          <Radio.Root
            key={type}
            value={type}
            className={cn(
              "flex cursor-pointer flex-col items-start gap-0.5 rounded-xl border bg-card p-3 text-left outline-none hover:border-foreground/25",
              "focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-foreground data-checked:ring-1 data-checked:ring-foreground data-disabled:cursor-default data-disabled:opacity-70",
            )}
          >
            <span className="text-sm font-medium">
              {t(PROJECT_TYPE_LABELS[type])}
            </span>
            <span className="text-xs text-muted-foreground">
              {t(TYPE_HINTS[type])}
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
                  toast.success(t("Saved"), {
                    description: t("Brand type: {type}.", { type: t(PROJECT_TYPE_LABELS[value]) }),
                  });
              })
            }
          >
            {pending ? t("Saving…") : t("Save")}
          </Button>
          <Button variant="ghost" onClick={() => setValue(project.type)}>
            {t("Reset")}
          </Button>
        </div>
      ) : null}
    </Row>
  );
}

function IndustryRow({ project, canEdit }: { project: Project; canEdit: boolean }) {
  const t = useT();
  const saved = project.industry ?? "";
  const [value, setValue] = useState(saved);
  const [pending, startTransition] = useTransition();
  const changed = value !== saved;
  return (
    <Row label="Industry" hint="Optional. Used in market research and pillar ideas." htmlFor="s-industry">
      <div className="flex flex-wrap gap-2">
        <SelectField
          id="s-industry"
          options={optionsOf(INDUSTRY_LABELS).map((o) => ({ ...o, label: t(o.label) }))}
          value={value}
          onValueChange={setValue}
          placeholder={t("Not set")}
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
                    toast.success(t("Saved"), {
                      description: isIndustry(value) ? t("Industry: {industry}.", { industry: t(INDUSTRY_LABELS[value]) }) : t("Industry cleared."),
                    });
                })
              }
            >
              {pending ? t("Saving…") : t("Save")}
            </Button>
            <Button variant="ghost" onClick={() => setValue(saved)}>
              {t("Reset")}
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
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const name = member.name ?? t("Unnamed member");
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
              {t("(you)")}
            </span>
          ) : null}
        </p>
        <p className="text-xs text-muted-foreground">
          {t(ROLE_HINTS[member.role])}
        </p>
      </div>
      {manageable ? (
        <>
          <SelectField
            aria-label={t("Role for {name}", { name })}
            value={member.role}
            disabled={pending}
            onValueChange={(role) =>
              startTransition(async () => {
                const r = await setMemberRole(projectId, member.userId, role);
                if (r.error) toast.error(r.error);
                else
                  toast.success(t("Saved"), {
                    description: t("{name} is now {role}.", { name, role: t(ROLE_LABELS[role as Member["role"]]) }),
                  });
              })
            }
            options={(["editor", "reviewer"] as const).map((r) => ({
              value: r,
              label: t(ROLE_LABELS[r]),
              description: t(ROLE_HINTS[r]),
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
                  aria-label={t("More for {name}", { name })}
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
                {t("Remove from brand")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <AlertDialog open={confirming} onOpenChange={setConfirming}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("Remove {name}?", { name })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("They lose access to this brand right away. Their posts stay.")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const r = await removeMember(projectId, member.userId);
                      if (r.error) toast.error(r.error);
                      else {
                        setConfirming(false);
                        toast(t("Removed {name}", { name }));
                      }
                    })
                  }
                >
                  {t("Remove")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : (
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
          {t(ROLE_LABELS[member.role])}
        </span>
      )}
    </li>
  );
}

function DeleteBrand({ project }: { project: Project }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const matches = typed.trim() === project.name;
  return (
    <div className="flex flex-wrap items-center gap-4 px-5 py-4">
      <p className="min-w-0 flex-1 text-sm text-muted-foreground">
        {t(
          "Delete this brand. Removes its brain, rubrics, channels, campaigns and posts. Scheduled posts won't go out. This can't be undone.",
        )}
      </p>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        {t("Delete brand")}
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
            <AlertDialogTitle>{t("Delete {name}?", { name: project.name })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Everything in this brand is deleted for the whole team. Type the brand name to confirm.")}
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
              aria-label={t("Brand name")}
              autoComplete="off"
              autoFocus
            />
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <AlertDialogFooter className="mt-2">
              <AlertDialogCancel type="button">{t("Cancel")}</AlertDialogCancel>
              <AlertDialogAction
                type="submit"
                variant="destructive"
                disabled={!matches || pending}
              >
                {pending ? t("Deleting…") : t("Delete forever")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export type { Member, Project };

/** Settings → General: name, type, industry, languages, and the owner's danger zone. */
export function GeneralSettings({
  project,
  languages,
  myRole,
}: {
  project: Project;
  languages: Enums["content_language"][];
  myRole: Enums["member_role"];
}) {
  const t = useT();
  const canEdit = myRole === "owner" || myRole === "editor";
  return (
    <>
      <Section id="general" title="Brand" description={canEdit ? undefined : "Only owners and editors can change these."}>
        <NameRow project={project} canEdit={canEdit} />
        <TypeRow project={project} canEdit={canEdit} />
        <IndustryRow project={project} canEdit={canEdit} />
        <Row label="Languages" hint="What posts are written in.">
          <div className="flex flex-wrap items-center gap-2">
            {languages.length ? (
              languages.map((l) => (
                <span key={l} className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                  {t(LANGUAGE_LABELS[l])}
                </span>
              ))
            ) : (
              <span className="text-sm text-muted-foreground">{t("Not set yet")}</span>
            )}
            <Link href={`/projects/${project.id}/brain`} className="text-sm font-medium underline-offset-2 hover:underline">
              {t("Edit in Brand brain →")}
            </Link>
          </div>
        </Row>
      </Section>
      {myRole === "owner" ? (
        <Section id="danger" title="Danger zone" danger>
          <DeleteBrand project={project} />
        </Section>
      ) : null}
    </>
  );
}

/** Settings → Team: members, invites, and no-login client review links. */
export function TeamSettings({
  project,
  members,
  userId,
  myRole,
  invites,
  reviewLinks,
}: {
  project: Project;
  members: Member[];
  userId: string;
  myRole: Enums["member_role"];
  invites: PendingInvite[];
  reviewLinks: ActiveReviewLink[];
}) {
  const t = useT();
  const canEdit = myRole === "owner" || myRole === "editor";
  const isOwner = myRole === "owner";
  return (
    <>
      <Section id="team" title="People" description={t(members.length === 1 ? "{count} person has access to this brand." : "{count} people have access to this brand.", { count: members.length })}>
        <ul className="divide-y">
          {members.map((m) => (
            <MemberRow key={m.userId} projectId={project.id} member={m} isMe={m.userId === userId} isOwner={isOwner} />
          ))}
        </ul>
        {isOwner ? (
          <TeamInvites projectId={project.id} brandName={project.name} invites={invites} />
        ) : (
          <p className="px-5 py-3 text-xs text-muted-foreground">{t("Only the owner can invite people.")}</p>
        )}
      </Section>
      {canEdit ? (
        <Section id="review" title="Client review" description="No-login links for clients to approve posts.">
          <ReviewLinks projectId={project.id} links={reviewLinks} />
        </Section>
      ) : null}
    </>
  );
}

/** Settings → Autopilot. */
export function AutopilotSection({ projectId, data, canEdit }: { projectId: string; data: AutopilotSettingsData; canEdit: boolean }) {
  return (
    <Section
      id="autopilot"
      title="Autopilot"
      description={
        canEdit
          ? "Postbrain plans, drafts and learns for this brand on a schedule. You review; it never publishes."
          : "Only owners and editors can change Autopilot."
      }
    >
      <AutopilotSettings projectId={projectId} data={data} canEdit={canEdit} />
    </Section>
  );
}
