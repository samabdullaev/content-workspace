"use client";

import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string; external?: boolean };
type NavGroup = { label: string; links: NavLink[] };

/** Account-level Settings pages: yours across all brands, reachable with or without a brand open. */
export const ACCOUNT_SECTIONS = ["profile", "telegram", "plan", "agents", "keys", "webhooks"] as const;
export type AccountSection = (typeof ACCOUNT_SECTIONS)[number];

/**
 * Where an account page lives: inside the open brand's Settings (/projects/[id]/settings/<section>) so the brand's
 * layout and this nav stay in place, or under /account/<section> when no brand is open.
 */
export function accountHref(section: AccountSection, brandId: string | null) {
  return brandId ? `/projects/${brandId}/settings/${section}` : `/account/${section}`;
}

/** The Settings hub's left nav, grouped like Linear/Vercel: Brand (when a brand is open), Account, Billing, Integrations. */
export function settingsGroups(brandId: string | null): NavGroup[] {
  const brand = brandId ? `/projects/${brandId}` : null;
  const account = (section: AccountSection) => accountHref(section, brandId);
  return [
    ...(brand
      ? [
          {
            label: "Brand",
            links: [
              { href: `${brand}/settings/general`, label: "General" },
              { href: `${brand}/settings/team`, label: "Team" },
              { href: `${brand}/channels`, label: "Channels", external: true },
            ],
          },
        ]
      : []),
    {
      label: "Account",
      links: [
        { href: account("profile"), label: "Profile" },
        { href: account("telegram"), label: "Telegram notifications" },
      ],
    },
    { label: "Billing", links: [{ href: account("plan"), label: "Plan & credits" }] },
    {
      label: "Integrations",
      links: [
        // Inside a brand, AI agents is its own page (sidebar → Automate); without a brand it stays here.
        ...(brandId ? [] : [{ href: account("agents"), label: "AI agents" }]),
        { href: account("keys"), label: "API keys" },
        { href: account("webhooks"), label: "Webhooks" },
      ],
    },
  ];
}

/** The small "Settings" label above the Settings hub (a client component so it follows the UI language). */
export function SettingsEyebrow() {
  const t = useT();
  return <p className="-mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("Settings")}</p>;
}

export function SettingsNav({ brandId }: { brandId: string | null }) {
  const pathname = usePathname();
  const t = useT();
  const groups = settingsGroups(brandId);
  const isActive = (href: string) => href.split("?")[0] === pathname;

  return (
    <nav aria-label={t("Settings")} className="min-w-0 lg:sticky lg:top-6">
      {/* Phones and tablets: one row that scrolls sideways. */}
      <ul className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 md:-mx-7 md:px-7 lg:hidden">
        {groups.flatMap((g) =>
          g.links.map((l) => (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-1 rounded-full border px-3 text-sm whitespace-nowrap",
                  isActive(l.href) ? "border-foreground bg-foreground text-white" : "bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {t(l.label)}
                {l.external ? <ArrowUpRightIcon aria-hidden className="size-3.5" /> : null}
              </Link>
            </li>
          )),
        )}
      </ul>
      {/* Desktop: grouped list. */}
      <div className="hidden flex-col gap-4 lg:flex">
        {groups.map((g) => (
          <div key={g.label} className="flex flex-col gap-0.5">
            <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">{t(g.label)}</p>
            <ul className="flex flex-col gap-0.5">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={isActive(l.href) ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm transition-colors",
                      isActive(l.href)
                        ? "bg-white font-medium text-foreground shadow-[0_1px_2px_rgba(17,17,17,0.06)]"
                        : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
                    )}
                  >
                    {t(l.label)}
                    {l.external ? <ArrowUpRightIcon aria-label={t("Opens the Channels page")} className="size-3.5" /> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
