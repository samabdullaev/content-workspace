"use client";

import { CommandPalette } from "@/components/app/command-palette";
import { NewPostButton } from "@/components/app/new-post-dialog";
import { NotificationsBell } from "@/components/app/notifications-bell";
import {
  CalendarDaysIcon,
  ChartLineIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  CoinsIcon,
  LayoutGridIcon,
  ListChecksIcon,
  PlusIcon,
  SettingsIcon,
  SparklesIcon,
  SunIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { signOut } from "@/app/login/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { SECTIONS, placeOf, type NavPlace } from "@/components/app/section-tabs";
import { PROJECT_TYPE_LABELS } from "@/lib/constants";
import { meterLabel, type CreditsMeter } from "@/lib/credits";
import type { ProjectShell } from "@/lib/data/projects";

// The brand sidebar: four places plus Settings. Each place may hold several pages (see SECTIONS),
// so its item stays highlighted on any of them, e.g. Brand on /rubrics.
const NAV: { place: NavPlace; label: string; segment: string; icon: LucideIcon; hint: string }[] = [
  { place: "today", label: "Today", segment: "home", icon: SunIcon, hint: "What needs you today" },
  { place: "calendar", label: SECTIONS.calendar.label, segment: "plan", icon: CalendarDaysIcon, hint: "Plan · Campaigns" },
  { place: "insights", label: SECTIONS.insights.label, segment: "results", icon: ChartLineIcon, hint: "Results · Market" },
  { place: "brand", label: SECTIONS.brand.label, segment: "brain", icon: SparklesIcon, hint: "Brain · Pillars · Channels · Library" },
];

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "P";
}

type AppSidebarProps = Omit<ProjectShell, "project" | "setup" | "role"> & {
  /** The brand being worked on, or null on All brands. */
  project: ProjectShell["project"] | null;
  setup?: ProjectShell["setup"];
  role?: ProjectShell["role"];
};

/** Footer: credits left this month, linking to Plan & credits. */
function CreditsMeterLink({ meter, active }: { meter: CreditsMeter; active: boolean }) {
  const label = meterLabel(meter);
  const share = meter.total > 0 ? meter.left / meter.total : 0;
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={label}
          isActive={active}
          className="h-auto py-2 data-active:bg-white data-active:shadow-[0_1px_2px_rgba(17,17,17,0.06)]"
          render={<Link href="/account/plan" />}
        >
          <CoinsIcon />
          <span className="grid flex-1 gap-1.5">
            <span className="truncate text-xs text-muted-foreground">{label}</span>
            <span className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span
                className={share <= 0.1 ? "block h-full rounded-full bg-destructive" : "block h-full rounded-full bg-brand"}
                style={{ width: `${Math.round(share * 100)}%` }}
              />
            </span>
          </span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function BrandSquare({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  return (
    <span
      className={
        size === "md"
          ? "flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-linear-to-br from-[#ffb547] to-brand font-heading font-bold text-white group-data-[collapsible=icon]:size-8"
          : "flex size-6 shrink-0 items-center justify-center rounded-md bg-linear-to-br from-[#ffb547] to-brand text-xs font-semibold text-white"
      }
    >
      {initial(name)}
    </span>
  );
}

export function AppSidebar({ project, projects, user, setup = null, role = null }: AppSidebarProps) {
  const pathname = usePathname();
  const place = placeOf(pathname, useSearchParams().get("tab"));
  const base = project ? `/projects/${project.id}` : null;

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        {/* Brand switcher + bell side by side; stacked in the collapsed icon rail. */}
        <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton size="lg" className="min-w-0 data-popup-open:bg-sidebar-accent">
                  {project ? (
                    <BrandSquare name={project.name} />
                  ) : (
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-foreground text-white group-data-[collapsible=icon]:size-8">
                      <LayoutGridIcon className="size-4" />
                    </span>
                  )}
                  <span className="grid flex-1 text-left leading-tight">
                    <span className="truncate font-semibold">{project ? project.name : "All brands"}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {project ? PROJECT_TYPE_LABELS[project.type] : `${projects.length} brand${projects.length === 1 ? "" : "s"}`}
                    </span>
                  </span>
                  <ChevronsUpDownIcon className="text-muted-foreground" />
                </SidebarMenuButton>
              }
            />
            <DropdownMenuContent align="start" className="w-60">
              <DropdownMenuItem render={<Link href="/projects" />}>
                <span className="flex size-6 items-center justify-center rounded-md bg-foreground text-white">
                  <LayoutGridIcon className="size-3.5" />
                </span>
                <span>All brands</span>
                {project ? null : <CheckIcon className="ml-auto" aria-label="Current" />}
              </DropdownMenuItem>
              {projects.length > 0 ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Brands</DropdownMenuLabel>
                    {projects.map((p) => (
                      <DropdownMenuItem key={p.id} render={<Link href={`/projects/${p.id}/home`} />}>
                        <BrandSquare name={p.name} size="sm" />
                        <span className="truncate">{p.name}</span>
                        {p.id === project?.id ? <CheckIcon className="ml-auto" aria-label="Current" /> : null}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href="/projects?new=1" />}>
                <PlusIcon /> New brand
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <NotificationsBell />
        </div>
        {project && (role === "owner" || role === "editor") ? <NewPostButton projectId={project.id} /> : null}
        {project ? <CommandPalette projectId={project.id} brands={projects} /> : null}
      </SidebarHeader>
      <SidebarContent>
        {base ? null : (
          <SidebarGroup>
            <SidebarGroupLabel>Brands</SidebarGroupLabel>
            <SidebarMenu>
              {projects.map((p, i) => (
                <SidebarMenuItem key={p.id}>
                  <SidebarMenuButton tooltip={p.name} render={<Link href={`/projects/${p.id}/home`} />}>
                    <BrandSquare name={p.name} size="sm" />
                    <span className="truncate">{p.name}</span>
                    {i < 9 ? (
                      <kbd className="ml-auto rounded-[5px] border bg-white px-1.5 font-sans text-[11px] text-muted-foreground" title={`Press ${i + 1}`}>
                        {i + 1}
                      </kbd>
                    ) : null}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="New brand" className="text-muted-foreground" render={<Link href="/projects?new=1" />}>
                  <PlusIcon />
                  <span>New brand</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )}
        {base ? (
          <SidebarGroup>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.place}>
                  <SidebarMenuButton
                    tooltip={`${item.label}: ${item.hint}`}
                    isActive={place === item.place}
                    className="data-active:bg-white data-active:shadow-[0_1px_2px_rgba(17,17,17,0.06)]"
                    render={<Link href={`${base}/${item.segment}`} />}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ) : null}
      </SidebarContent>
      <SidebarFooter>
        {base ? (
          <SidebarMenu>
            {setup ? (
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={`Finish setup: ${setup.done} of ${setup.total} done`}
                  isActive={place === "setup"}
                  className="data-active:bg-white data-active:shadow-[0_1px_2px_rgba(17,17,17,0.06)]"
                  render={<Link href={`${base}/start`} />}
                >
                  <ListChecksIcon />
                  <span>Finish setup</span>
                </SidebarMenuButton>
                <SidebarMenuBadge aria-label={`${setup.done} of ${setup.total} steps done`}>
                  {setup.done}/{setup.total}
                </SidebarMenuBadge>
              </SidebarMenuItem>
            ) : null}
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Settings"
                isActive={place === "settings"}
                className="data-active:bg-white data-active:shadow-[0_1px_2px_rgba(17,17,17,0.06)]"
                render={<Link href={`${base}/settings`} />}
              >
                <SettingsIcon />
                <span>Settings</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        ) : null}
        <CreditsMeterLink meter={user.credits} active={pathname === "/account/plan"} />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" className="bg-white shadow-[0_1px_2px_rgba(17,17,17,0.06)] group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:shadow-none">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-white group-data-[collapsible=icon]:size-8">
                  {initial(user.name)}
                </span>
                <span className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-[13px] font-semibold">{user.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                </span>
              </SidebarMenuButton>
            }
          />
          <DropdownMenuContent align="start" side="top" className="w-56">
            <DropdownMenuItem render={<Link href="/projects" />}>All brands</DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/account" />}>Account &amp; Telegram</DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/account/agents" />}>AI agents &amp; API</DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/account/plan" />}>Plan &amp; credits</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void signOut()}>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
