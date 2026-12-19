"use client";

import { CommandPalette } from "@/components/app/command-palette";
import { CheckIcon, ChevronsUpDownIcon, LayoutGridIcon, PlusIcon } from "lucide-react";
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
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { PROJECT_TYPE_LABELS } from "@/lib/constants";
import type { ProjectShell } from "@/lib/data/projects";

const ICONS = {
  home: <path d="M3 11 12 3l9 8M5 9.5V20h5v-6h4v6h5V9.5" />,
  plan: <path d="M3 10h18M8 2v4M16 2v4M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />,
  campaigns: <path d="M4 22V4a1 1 0 0 1 1-1h12l-2 4 2 4H5" />,
  brain: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-4 9h8m-4-4v8" />,
  rubrics: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  channels: <path d="m22 2-7 20-4-9-9-4Z" />,
  results: <path d="M3 3v18h18M7 15l4-4 3 3 6-6" />,
  library: <path d="M4 19.5V4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5Zm0 0A1.5 1.5 0 0 0 5.5 21H20M9 7h7" />,
  settings: <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" />,
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

const GROUPS: { label: string; items: { segment: string; label: string; icon: keyof typeof ICONS }[] }[] = [
  {
    label: "Workspace",
    items: [
      { segment: "home", label: "Home", icon: "home" },
      { segment: "plan", label: "Plan", icon: "plan" },
      { segment: "campaigns", label: "Campaigns", icon: "campaigns" },
      { segment: "results", label: "Results", icon: "results" },
    ],
  },
  {
    label: "Setup",
    items: [
      { segment: "brain", label: "Brand brain", icon: "brain" },
      { segment: "library", label: "Library", icon: "library" },
      { segment: "rubrics", label: "Rubrics", icon: "rubrics" },
      { segment: "channels", label: "Channels", icon: "channels" },
    ],
  },
];

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "P";
}

type AppSidebarProps = Omit<ProjectShell, "project"> & {
  /** The brand being worked on, or null on All brands. */
  project: ProjectShell["project"] | null;
};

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

export function AppSidebar({ project, projects, user }: AppSidebarProps) {
  const pathname = usePathname();
  const base = project ? `/projects/${project.id}` : null;

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" className="data-popup-open:bg-sidebar-accent">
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
        {base && GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => {
                const href = `${base}/${item.segment}`;
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <SidebarMenuItem key={item.segment}>
                    <SidebarMenuButton
                      tooltip={item.label}
                      isActive={active}
                      className="data-active:bg-white data-active:shadow-[0_1px_2px_rgba(17,17,17,0.06)]"
                      render={<Link href={href} />}
                    >
                      <Icon name={item.icon} />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        {base ? (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Settings" isActive={pathname === `${base}/settings`} render={<Link href={`${base}/settings`} />}>
                <Icon name="settings" />
                <span>Settings</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        ) : null}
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
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void signOut()}>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
