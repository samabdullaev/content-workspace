"use client";

import {
  BellIcon,
  BookMarkedIcon,
  BotIcon,
  CalendarDaysIcon,
  ChartLineIcon,
  CheckIcon,
  CoinsIcon,
  FlagIcon,
  HouseIcon,
  KeyRoundIcon,
  KeyboardIcon,
  ListChecksIcon,
  ListTreeIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  SettingsIcon,
  SparklesIcon,
  TelescopeIcon,
  UserIcon,
  UsersIcon,
  WebhookIcon,
  type LucideIcon,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  quickCreatePost,
  searchPosts,
  type PaletteItem,
} from "@/app/(app)/projects/[projectId]/palette-actions";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { NEW_POST_EVENT } from "@/components/app/new-post-dialog";
import { accountHref, type AccountSection } from "@/components/app/settings-nav";
import { STATUS_STYLES } from "@/lib/constants";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";

type Brand = { id: string; name: string };

// "Go to" targets, grouped like the sidebar. `keys` are the second key of a G-chord (first one is shown).
// Today is gone (Calendar is the brand's main page): G H, the old Home chord, now opens the Calendar too.
const PAGES: {
  path: string;
  label: string;
  section?: string;
  keys: string[];
  keywords?: string[];
  icon: LucideIcon;
}[] = [
  { path: "plan", label: "Calendar", section: "Plan", keys: ["P", "H"], keywords: ["plan", "month", "today", "home", "ready for you"], icon: CalendarDaysIcon },
  { path: "campaigns", label: "Campaigns", section: "Plan", keys: ["C"], keywords: ["events", "launches"], icon: FlagIcon },
  { path: "results", label: "Results", section: "Insights", keys: ["E"], keywords: ["insights", "numbers", "views", "this month"], icon: ChartLineIcon },
  { path: "market", label: "Market", section: "Insights", keys: ["M"], keywords: ["market brief", "research", "competitors"], icon: TelescopeIcon },
  { path: "brain", label: "Brain", section: "Brand", keys: ["B"], keywords: ["brand brain", "voice", "rules"], icon: SparklesIcon },
  { path: "rubrics", label: "Pillars", section: "Brand", keys: ["R"], keywords: ["rubrics", "series", "topics"], icon: ListTreeIcon },
  { path: "channels", label: "Channels", section: "Brand", keys: ["N"], keywords: ["telegram", "linkedin"], icon: SendIcon },
  { path: "library", label: "Library", section: "Brand", keys: ["L"], keywords: ["snippets", "terms"], icon: BookMarkedIcon },
  { path: "settings/general", label: "Settings", keys: ["S"], keywords: ["brand settings", "general"], icon: SettingsIcon },
  { path: "settings/team", label: "Team", section: "Settings", keys: [], keywords: ["members", "invite", "client review"], icon: UsersIcon },
  { path: "settings/autopilot", label: "Autopilot", section: "Settings", keys: [], keywords: ["run now", "budget"], icon: BotIcon },
  { path: "start", label: "Setup guide", keys: [], keywords: ["finish setup", "onboarding"], icon: ListChecksIcon },
];

// Account-level settings (no brand in the URL); ?brand= keeps this brand in the sidebar.
const ACCOUNT_PAGES: { path: AccountSection; label: string; keywords: string[]; icon: LucideIcon }[] = [
  { path: "profile", label: "Profile", keywords: ["account", "name"], icon: UserIcon },
  { path: "telegram", label: "Telegram notifications", keywords: ["account", "bot", "notifications"], icon: BellIcon },
  { path: "plan", label: "Plan & credits", keywords: ["billing", "credits", "upgrade"], icon: CoinsIcon },
  { path: "agents", label: "AI agents", keywords: ["mcp", "claude", "cursor"], icon: BotIcon },
  { path: "keys", label: "API keys", keywords: ["api", "token"], icon: KeyRoundIcon },
  { path: "webhooks", label: "Webhooks", keywords: ["zapier", "make", "n8n"], icon: WebhookIcon },
];

const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: "⌘ K", label: "Search and commands" },
  { keys: "Shift N or C", label: "New post" },
  { keys: "G then P / C", label: "Plan: Calendar, Campaigns (G H also opens Calendar)" },
  { keys: "G then E / M", label: "Insights: Results, Market" },
  { keys: "G then B / R / N / L", label: "Brand: Brain, Pillars, Channels, Library" },
  { keys: "G then S", label: "Settings" },
  { keys: "⌘ 1–9", label: "Switch brand" },
  { keys: "⌘ B", label: "Show or hide the sidebar" },
  { keys: "?", label: "This list" },
];

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return Boolean(
    el &&
    (el.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) ||
      el.closest("[role=dialog]")),
  );
}

export function CommandPalette({
  projectId,
  brands,
  trigger = true,
}: {
  projectId: string;
  brands: Brand[];
  trigger?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"root" | "new">("root");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PaletteItem[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const gPressed = useRef(0);

  const base = `/projects/${projectId}`;
  // Switching brand keeps the same page, settings sub-pages included (a post id doesn't carry over).
  const parts = pathname.split("/");
  const samePage = parts[1] !== "projects" || !parts[3] || parts[3] === "items" ? "plan" : parts.slice(3).join("/");

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };
  const switchBrand = (id: string) => go(`/projects/${id}/${samePage}`);

  const openPalette = (nextMode: "root" | "new" = "root") => {
    setMode(nextMode);
    setQuery("");
    setOpen(true);
  };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMode("root");
        setQuery("");
        setOpen((o) => !o);
        return;
      }
      if (mod && /^[1-9]$/.test(e.key)) {
        const brand = brands[Number(e.key) - 1];
        if (brand) {
          e.preventDefault();
          router.push(`/projects/${brand.id}/${samePage}`);
        }
        return;
      }
      if (mod || e.altKey || isTyping(e.target)) return;
      if (Date.now() - gPressed.current < 1000) {
        const page = PAGES.find((p) => p.keys.includes(e.key.toUpperCase()));
        gPressed.current = 0;
        if (page) {
          // The second key of a G-chord belongs to the palette only (pages also use single letters like R or S).
          e.preventDefault();
          e.stopImmediatePropagation();
          router.push(`${base}/${page.path}`);
        }
        return;
      }
      if (e.key === "g") {
        gPressed.current = Date.now();
        e.stopImmediatePropagation();
      } else if (e.key === "c" || (e.shiftKey && e.key === "N")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        // The sidebar's New post dialog handles it (and cancels the event); without it, the palette's quick title.
        const handled = !window.dispatchEvent(new Event(NEW_POST_EVENT, { cancelable: true }));
        if (handled) return;
        setMode("new");
        setQuery("");
        setOpen(true);
      } else if (e.key === "?") {
        e.stopImmediatePropagation();
        setHelpOpen(true);
      }
    }
    // Capture phase so palette shortcuts run before (and can stop) page-level single-letter shortcuts.
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [base, brands, router, samePage]);

  // Live post search, debounced.
  useEffect(() => {
    if (!open || mode !== "root") return;
    const timer = setTimeout(() => {
      searchPosts(projectId, query).then(setResults, () => setResults([]));
    }, 150);
    return () => clearTimeout(timer);
  }, [open, mode, query, projectId]);

  const createPost = () =>
    startTransition(async () => {
      const res = await quickCreatePost(projectId, query);
      if (res.error || !res.id) {
        toast.error(res.error ?? t("Couldn't add the post."));
        return;
      }
      toast.success(t("Post added to your ideas"));
      go(`${base}/items/${res.id}`);
    });

  return (
    <>
      {trigger ? (
        <button
          type="button"
          onClick={() => openPalette()}
          aria-label={t("Search or jump to (⌘K)")}
          className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg border bg-white/60 px-2.5 text-sm text-muted-foreground transition-colors hover:bg-white hover:text-foreground group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <SearchIcon className="hidden size-4 group-data-[collapsible=icon]:block" />
          <span className="flex-1 text-left group-data-[collapsible=icon]:hidden">{t("Search or jump to…")}</span>
          <kbd className="rounded border bg-card px-1.5 font-sans text-[11px] group-data-[collapsible=icon]:hidden">
            ⌘K
          </kbd>
        </button>
      ) : null}

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t("Search and commands")}
        description={t("Search posts, jump to a page or run a command")}
      >
        <Command shouldFilter={mode === "root"} className="rounded-none">
          {mode === "new" ? (
            <div className="p-1">
              <CommandInput
                autoFocus
                placeholder={t("New post title, then Enter…")}
                value={query}
                onValueChange={setQuery}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim() && !pending)
                    createPost();
                  if (e.key === "Backspace" && !query) setMode("root");
                }}
              />
              <p className="px-3 py-3 text-xs text-muted-foreground">
                {pending
                  ? t("Adding…")
                  : t("It goes into your ideas and opens in the editor. Backspace on empty goes back.")}
              </p>
            </div>
          ) : (
            <>
              <CommandInput
                placeholder={t("Search posts or type a command…")}
                value={query}
                onValueChange={setQuery}
              />
              <CommandList className="max-h-[420px]">
                <CommandEmpty>{t("Nothing found.")}</CommandEmpty>
                <CommandGroup heading={t("Actions")}>
                  <CommandItem
                    onSelect={() => {
                      setMode("new");
                    }}
                  >
                    <PlusIcon /> {t("New post")} <CommandShortcut>C</CommandShortcut>
                  </CommandItem>
                  <CommandItem onSelect={() => go(`${base}/plan`)}>
                    <SparklesIcon /> {t("Plan the month with AI")}
                  </CommandItem>
                  <CommandItem
                    onSelect={() => {
                      setOpen(false);
                      setHelpOpen(true);
                    }}
                  >
                    <KeyboardIcon /> {t("Keyboard shortcuts")}{" "}
                    <CommandShortcut>?</CommandShortcut>
                  </CommandItem>
                </CommandGroup>
                {results.length > 0 ? (
                  <>
                    <CommandSeparator />
                    <CommandGroup heading={query ? t("Posts") : t("Recent posts")}>
                      {results.map((item) => {
                        const status =
                          STATUS_STYLES[
                            item.status as keyof typeof STATUS_STYLES
                          ];
                        return (
                          <CommandItem
                            key={item.id}
                            value={`post ${item.title} ${item.id}`}
                            onSelect={() => go(`${base}/items/${item.id}`)}
                          >
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-2 py-0.5 text-[11px]",
                                status?.className,
                              )}
                            >
                              {status ? t(status.label) : item.status}
                            </span>
                            <span className="truncate">{item.title}</span>
                            {item.planned_for ? (
                              <CommandShortcut className="tracking-normal">
                                {new Date(
                                  `${item.planned_for}T00:00:00Z`,
                                ).toLocaleDateString("en-GB", {
                                  day: "numeric",
                                  month: "short",
                                  timeZone: "UTC",
                                })}
                              </CommandShortcut>
                            ) : null}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </>
                ) : null}
                <CommandSeparator />
                <CommandGroup heading={t("Go to")}>
                  {PAGES.map((p) => (
                    <CommandItem
                      key={p.path}
                      value={`${p.section ? t(p.section) : ""} ${t(p.label)}`}
                      keywords={[...(p.keywords ?? []), p.label]}
                      onSelect={() => go(`${base}/${p.path}`)}
                    >
                      <p.icon />
                      {p.section ? (
                        <span className="text-muted-foreground">{t(p.section)} ·</span>
                      ) : null}
                      {t(p.label)}
                      {p.keys[0] ? (
                        <CommandShortcut>G {p.keys[0]}</CommandShortcut>
                      ) : null}
                    </CommandItem>
                  ))}
                  <CommandItem onSelect={() => go("/projects")}>
                    <HouseIcon /> {t("All brands")}
                  </CommandItem>
                  {ACCOUNT_PAGES.map((p) => (
                    <CommandItem
                      key={p.path}
                      value={`${t("Settings")} ${t(p.label)}`}
                      keywords={[...p.keywords, p.label]}
                      onSelect={() => go(accountHref(p.path, projectId))}
                    >
                      <p.icon />
                      <span className="text-muted-foreground">{t("Settings")} ·</span>
                      {t(p.label)}
                    </CommandItem>
                  ))}
                </CommandGroup>
                {brands.length > 1 ? (
                  <>
                    <CommandSeparator />
                    <CommandGroup heading={t("Switch brand")}>
                      {brands.map((b, i) => (
                        <CommandItem
                          key={b.id}
                          value={`brand ${b.name}`}
                          onSelect={() => switchBrand(b.id)}
                        >
                          {b.id === projectId ? (
                            <CheckIcon />
                          ) : (
                            <span className="size-4" />
                          )}{" "}
                          {b.name}
                          {i < 9 ? (
                            <CommandShortcut>⌘{i + 1}</CommandShortcut>
                          ) : null}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </>
                ) : null}
              </CommandList>
            </>
          )}
        </Command>
      </CommandDialog>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Keyboard shortcuts")}</DialogTitle>
            <DialogDescription>
              {t("Shortcuts work when you aren't typing in a field.")}
            </DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col divide-y text-sm">
            {SHORTCUTS.map((s) => (
              <li
                key={s.keys}
                className="flex items-center justify-between gap-4 py-2"
              >
                <span className="text-muted-foreground">{t(s.label)}</span>
                <kbd className="shrink-0 rounded border bg-muted px-1.5 font-sans text-xs">
                  {t(s.keys)}
                </kbd>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
