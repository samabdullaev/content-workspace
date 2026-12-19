# Navigation: four places, not ten pages

Sat 19 Dec 2026. Replaces the "Workspace / Setup" sidebar (10 items). No route moved; every old URL still works.

## Why

Sam asked whether the app was still hard to understand and navigate, and it was. Our users are founders who want results, not process. Ten sidebar items made them learn our process before they could use the app ("what's a rubric? is Campaigns different from Plan?"). Linear, Notion and Buffer show a handful of top-level places, with related pages as tabs inside each one. We do the same.

## The map

```
[Brand ▾]  ⌘K
☀ Today        /home                      what needs you today
▦ Calendar     /plan · /campaigns         tabs: Plan · Campaigns   (post editor /items/* counts as Calendar)
↗ Insights     /results · /brain?tab=market   tabs: Results · Market
✦ Brand        /brain · /rubrics · /channels · /library   tabs: Brain · Pillars · Channels · Library
──
☑ Finish setup  3/6    /start   (owners/editors only; hidden once all 6 steps are done)
⚙ Settings     /settings
(avatar)       user menu: All brands · Account & Telegram · Sign out
```

- **One source:** `SECTIONS` and `placeOf()` in `src/components/app/section-tabs.tsx`. The sidebar, the tab rows and the ⌘K palette all read from them.
- **Section tabs:** `<SectionTabs section active />` sits at the top of every page in a section, so Plan and Campaigns feel like one place. The tabs are plain links (each page keeps its URL) and scroll sideways at 375px.
- **Active state:** a sidebar item stays highlighted on any of its pages (Brand on `/rubrics`, Calendar in the post editor). On `/brain`, `?tab=market` makes it Insights · Market, and switching Brand brain's own Brand | Market tab moves the highlight with it.
- **"Pillars"** replaces "Rubrics" in UI copy. It's the word founders know (Buffer's glossary uses it). Code, routes and the database keep `rubrics`.
- **Setup stays visible** until it's done: "Finish setup · 3/6" uses the same six checks as Home's setup card (`src/lib/data/setup-progress.ts`, loaded with the project shell).
- **Plain-language headers:** each page's description says in one line what it's for, e.g. Pillars: "The few topics you post about again and again, and how often."

## Keyboard

G then T Today (G H still works) · P Plan · C Campaigns · E Results · M Market · B Brain · R Pillars · N Channels (was G T) · L Library · S Settings. ⌘K finds pages by old names too ("rubrics", "home").

## Follow-ups

- Home's `buildSteps` should read the checks in `setup-progress.ts` so the six steps live in one place.
- Market is still a tab inside Brand brain. If the double tab row (Insights tabs + Brand | Market) confuses people, give Market its own route.
- Remaining "rubric" copy in files other agents were editing: home, results, settings, landing, `lib/data/brand-pulse.ts`, `projects/actions.ts`, `queue-actions.ts`.
