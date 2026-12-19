"use client";

import { CommandPalette } from "@/components/app/command-palette";
import { accountHref } from "@/components/app/settings-nav";
import { NewPostButton } from "@/components/app/new-post-dialog";
import { NotificationsBell } from "@/components/app/notifications-bell";
import {
  BookMarkedIcon,
  BotIcon,
  CalendarDaysIcon,
  PlugIcon,
  ChartLineIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  CoinsIcon,
  FlagIcon,
  LayoutGridIcon,
  ListChecksIcon,
  ListTreeIcon,
  PlusIcon,
  SendIcon,
  SettingsIcon,
  SparklesIcon,
  TelescopeIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  useSidebar,
} from "@/components/ui/sidebar";
import { NAV_GROUPS, placeOf, type NavKey } from "@/components/app/nav-map";
import { PROJECT_TYPE_LABELS } from "@/lib/constants";
import { formatResetDay, type CreditsMeter } from "@/lib/credits";
import { useLocale, useT } from "@/components/i18n/i18n-provider";
import type { ProjectShell } from "@/lib/data/projects";
import { SidebarToggle } from "@/components/app/sidebar-toggle";
import { cn } from "@/lib/utils";
import { LanguageMenu } from "@/components/i18n/language-menu";

// The brand sidebar lists every page, in groups (NAV_GROUPS in nav-map.ts). No page has section tabs.
const ICONS: Record<NavKey, LucideIcon> = {
  plan: CalendarDaysIcon,
  campaigns: FlagIcon,
  results: ChartLineIcon,
  market: TelescopeIcon,
  brain: SparklesIcon,
  rubrics: ListTreeIcon,
  channels: SendIcon,
  library: BookMarkedIcon,
  autopilot: BotIcon,
  agents: PlugIcon,
};

const ACTIVE = "data-active:bg-white data-active:shadow-[0_1px_2px_rgba(17,17,17,0.06)]";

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
function CreditsMeterLink({ meter, active, href }: { meter: CreditsMeter; active: boolean; href: string }) {
  const t = useT();
  const label = t("{left} of {total} credits left · resets {date}", { left: meter.left, total: meter.total, date: formatResetDay(meter.resetsAt) });
  const share = meter.total > 0 ? meter.left / meter.total : 0;
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={label}
          isActive={active}
          className="h-auto py-2 data-active:bg-white data-active:shadow-[0_1px_2px_rgba(17,17,17,0.06)]"
          render={<Link href={href} />}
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
  const t = useT();
  const locale = useLocale();
  const { state: sidebarState } = useSidebar();
  const pathname = usePathname();
  const place = placeOf(pathname);
  const base = project ? `/projects/${project.id}` : null;
  // One Settings hub: brand settings when a brand is open, otherwise the account pages.
  const settingsHref = base ? `${base}/settings/general` : "/account/profile";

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
                    <span className="truncate font-semibold">{project ? project.name : t("All brands")}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {project ? t(PROJECT_TYPE_LABELS[project.type]) : t(projects.length === 1 ? "{count} brand" : "{count} brands", { count: projects.length })}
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
                <span>{t("All brands")}</span>
                {project ? null : <CheckIcon className="ml-auto" aria-label={t("Current")} />}
              </DropdownMenuItem>
              {projects.length > 0 ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>{t("Brands")}</DropdownMenuLabel>
                    {projects.map((p) => (
                      <DropdownMenuItem key={p.id} render={<Link href={`/projects/${p.id}/plan`} />}>
                        <BrandSquare name={p.name} size="sm" />
                        <span className="truncate">{p.name}</span>
                        {p.id === project?.id ? <CheckIcon className="ml-auto" aria-label={t("Current")} /> : null}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href="/projects?new=1" />}>
                <PlusIcon /> {t("New brand")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <NotificationsBell />
          <SidebarToggle />
        </div>
        {project && (role === "owner" || role === "editor") ? <NewPostButton projectId={project.id} /> : null}
        {project ? <CommandPalette projectId={project.id} brands={projects} /> : null}
      </SidebarHeader>
      <SidebarContent>
        {base ? null : (
          <SidebarGroup>
            <SidebarGroupLabel>{t("Brands")}</SidebarGroupLabel>
            <SidebarMenu>
              {projects.map((p, i) => (
                <SidebarMenuItem key={p.id}>
                  <SidebarMenuButton tooltip={p.name} render={<Link href={`/projects/${p.id}/plan`} />}>
                    <BrandSquare name={p.name} size="sm" />
                    <span className="truncate">{p.name}</span>
                    {i < 9 ? (
                      <kbd className="ml-auto rounded-[5px] border bg-white px-1.5 font-sans text-[11px] text-muted-foreground" title={t("Press {key}", { key: i + 1 })}>
                        {i + 1}
                      </kbd>
                    ) : null}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton tooltip={t("New brand")} className="text-muted-foreground" render={<Link href="/projects?new=1" />}>
                  <PlusIcon />
                  <span>{t("New brand")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )}
        {base
          ? NAV_GROUPS.map((group) => (
              <SidebarGroup key={group.id} className="py-1">
                <SidebarGroupLabel>{t(group.label)}</SidebarGroupLabel>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const Icon = ICONS[item.key];
                    return (
                      <SidebarMenuItem key={item.key}>
                        <SidebarMenuButton
                          tooltip={`${t(item.label)}: ${t(item.hint)}`}
                          isActive={place === item.key}
                          className={ACTIVE}
                          render={<Link href={`${base}/${item.path}`} />}
                        >
                          <Icon />
                          <span>{t(item.label)}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroup>
            ))
          : null}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {base && setup ? (
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip={t("Finish setup: {done} of {total} done", { done: setup.done, total: setup.total })}
                isActive={place === "setup"}
                className={ACTIVE}
                render={<Link href={`${base}/start`} />}
              >
                <ListChecksIcon />
                <span>{t("Finish setup")}</span>
              </SidebarMenuButton>
              <SidebarMenuBadge aria-label={t("{done} of {total} steps done", { done: setup.done, total: setup.total })}>
                {setup.done}/{setup.total}
              </SidebarMenuBadge>
            </SidebarMenuItem>
          ) : null}
          <SidebarMenuItem className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
            <SidebarMenuButton tooltip={t("Settings")} isActive={place === "settings"} className={cn(ACTIVE, "flex-1")} render={<Link href={settingsHref} />}>
              <SettingsIcon />
              <span>{t("Settings")}</span>
            </SidebarMenuButton>
            {/* Interface language: flag + code on the Settings row (no extra row, so nav items stay in view). */}
            <LanguageMenu
              locale={locale}
              mode="action"
              side="top"
              align="end"
              short
              compact={sidebarState === "collapsed"}
              className="h-8 shrink-0 px-2 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
            />
          </SidebarMenuItem>
        </SidebarMenu>
        <CreditsMeterLink meter={user.credits} active={pathname === accountHref("plan", project?.id ?? null)} href={accountHref("plan", project?.id ?? null)} />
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
            <DropdownMenuItem render={<Link href="/projects" />}>{t("All brands")}</DropdownMenuItem>
            <DropdownMenuItem render={<Link href={settingsHref} />}>{t("Settings")}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void signOut()}>{t("Sign out")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
