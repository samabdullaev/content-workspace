"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

/**
 * The app's navigation map, in one place: the sidebar, these tabs and the ⌘K palette all read it.
 * Routes never moved; sections only group existing pages so related pages feel like one place.
 */
export const SECTIONS = {
  calendar: {
    label: "Calendar",
    tabs: [
      { key: "plan", label: "Plan", path: "plan" },
      { key: "campaigns", label: "Campaigns", path: "campaigns" },
    ],
  },
  insights: {
    label: "Insights",
    tabs: [
      { key: "results", label: "Results", path: "results" },
      // The market brief is a tab inside Brand brain (/brain?tab=market); Insights links straight to it.
      { key: "market", label: "Market", path: "brain?tab=market" },
    ],
  },
  brand: {
    label: "Brand",
    tabs: [
      { key: "brain", label: "Brain", path: "brain" },
      { key: "rubrics", label: "Pillars", path: "rubrics" },
      { key: "channels", label: "Channels", path: "channels" },
      { key: "library", label: "Library", path: "library" },
    ],
  },
} as const;

export type SectionId = keyof typeof SECTIONS;
export type NavPlace = "today" | SectionId | "settings" | "setup";

/** Which sidebar item owns this URL. The post editor belongs to Calendar; Brand brain's Market tab to Insights. */
export function placeOf(pathname: string, tab: string | null): NavPlace | null {
  const segment = pathname.split("/")[3];
  switch (segment) {
    case "home":
      return "today";
    case "plan":
    case "campaigns":
    case "items":
      return "calendar";
    case "results":
      return "insights";
    case "brain":
      return tab === "market" ? "insights" : "brand";
    case "rubrics":
    case "channels":
    case "library":
      return "brand";
    case "settings":
      return "settings";
    case "start":
      return "setup";
    default:
      return null;
  }
}

type SectionTabsProps<S extends SectionId> = { section: S; active: (typeof SECTIONS)[S]["tabs"][number]["key"] };

function TabRow({ section, active, base }: { section: SectionId; active: string; base: string | null }) {
  const { label, tabs } = SECTIONS[section];
  return (
    <nav aria-label={label} className="-mx-5 overflow-x-auto px-5 md:-mx-7 md:px-7">
      <ul className="flex w-max min-w-full gap-1 border-b">
        {tabs.map((tab) => {
          const current = tab.key === active;
          const className = cn(
            "relative -mb-px inline-flex h-9 items-center rounded-t-md px-3 text-sm font-medium whitespace-nowrap transition-colors",
            current
              ? "border-b-2 border-foreground text-foreground"
              : "border-b-2 border-transparent text-muted-foreground hover:bg-black/[0.04] hover:text-foreground",
          );
          return (
            <li key={tab.key}>
              {base ? (
                <Link href={`${base}/${tab.path}`} aria-current={current ? "page" : undefined} className={className}>
                  {tab.label}
                </Link>
              ) : (
                <span className={className}>{tab.label}</span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function LiveTabs({ section, active }: { section: SectionId; active: string }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const base = pathname.split("/").slice(0, 3).join("/");
  // Brand brain's own Brand | Market switch changes ?tab=, so the row follows it to Insights · Market and back.
  if (pathname.endsWith("/brain")) {
    return tab === "market" ? (
      <TabRow section="insights" active="market" base={base} />
    ) : (
      <TabRow section="brand" active="brain" base={base} />
    );
  }
  return <TabRow section={section} active={active} base={base} />;
}

/** A row of link tabs at the top of each page in a section (Calendar, Insights, Brand). */
export function SectionTabs<S extends SectionId>({ section, active }: SectionTabsProps<S>) {
  // URL hooks need a Suspense boundary under Cache Components; the fallback is the same row without links.
  return (
    <Suspense fallback={<TabRow section={section} active={active} base={null} />}>
      <LiveTabs section={section} active={active} />
    </Suspense>
  );
}
