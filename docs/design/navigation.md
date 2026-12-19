# Navigation: groups and pages, two levels at most

Sat 19 Dec 2026, v3. Replaces "four places with section tabs" (v2). Every old URL still works (redirects below).

## Why

v2 grouped pages behind four sidebar items with a tab row on each page, so Market sat two tab rows deep (Insights tabs + Brand brain's Brand | Market). Sam decided: no page inside a page, no Today page, one Settings area. The sidebar now lists every page under a group label, the way Linear and Notion do. A page keeps at most one view switch (Calendar | Board on Plan, Library's own tabs).

## The map

```
[Brand ▾] 🔔  + New post  ⌘K
Plan
  ▦ Calendar     /plan          the brand's main page: the month (the "Ready for you" strip was removed 19 Dec, Sam: it took space without helping)
  ⚑ Campaigns    /campaigns
Insights
  ↗ Results      /results       "This month" cards (planned, published, results, rules) + streak on top
  ⌕ Market       /market        the market brief (was /brain?tab=market)
Brand
  ✦ Brain        /brain
  ☰ Pillars      /rubrics
  ➤ Channels     /channels
  ▤ Library      /library
Automate (also in the Settings hub)
  ◎ Autopilot    /settings/autopilot
  ⌁ AI agents    /settings/agents
──
☑ Finish setup  3/6   /start   (owners/editors; hidden once the six checks pass)
⚙ Settings            /projects/:id/settings/general (or /account/profile without a brand)
◔ Credits meter        /account/plan
(avatar)  All brands · Settings · Sign out
```

- **One source:** `NAV_GROUPS` and `placeOf()` in `src/components/app/nav-map.ts`. The sidebar and the ⌘K palette read them. The post editor (`/items/*`) highlights Calendar; `/account/*` highlights Settings.
- **Collapsed icon rail:** group labels fade out, every item keeps its tooltip ("Calendar: Every post for the month").
- **"Ready for you"** (`plan/ready/`): failed sends (retry / queue / back to approved), late posts, posts in review, and drafts Autopilot wrote that wait for a pick (same rule as its "N ready for your OK" count, `isReadyForReview` in `lib/autopilot/ready.ts`). One primary action per row. Collapsible; shrinks to a one-line Autopilot summary when nothing waits. The setup "Next step" card shows in it while setup is incomplete (steps from `lib/data/setup-progress.ts`, the same checks as the sidebar counter).
- **"Pillars"** is the UI word for rubrics; code, routes and the database keep `rubrics`.

## Settings hub

One layout (`SettingsFrame` + `SettingsNav` in `src/components/app/`), grouped nav on the left, a scrolling chip row on phones.

| Group | Page | Route |
| --- | --- | --- |
| Brand (only with a brand open) | General (name, type, industry, languages, danger zone) | `/projects/:id/settings/general` |
| | Team (people, invites, client review links) | `/projects/:id/settings/team` |
| | Autopilot | `/projects/:id/settings/autopilot` |
| | Channels → | `/projects/:id/channels` |
| Account | Profile (name, email) | `/account/profile` |
| | Telegram notifications | `/account/telegram` |
| Billing | Plan & credits | `/account/plan` |
| Integrations | AI agents | `/account/agents` |
| | API keys | `/account/keys` |
| | Webhooks | `/account/webhooks` |

Account pages take `?brand=<id>` (checked against your brands) so the sidebar and the Brand group stay on the brand you came from.

## Redirects (`next.config.ts`)

| Old | New |
| --- | --- |
| `/projects/:id` | `/projects/:id/plan` |
| `/projects/:id/home` | `/projects/:id/plan` |
| `/projects/:id/brain?tab=market` | `/projects/:id/market` |
| `/projects/:id/settings` | `/projects/:id/settings/general` |
| `/account` | `/account/profile` |

`/account/agents` keeps its URL (its Keys and Webhooks tabs are now their own pages).

## Setup

The guided setup (`/start`) ends with **Plan your first month** before Finish: one click runs Plan's `proposeMonth` (this month, or next month when fewer than 10 days are left) and starts Autopilot via `request_autopilot_run` (turning it on first if the plan allows), then shows what happened. Done when any AI-planned post exists.

## Keyboard

G then P (or H) Calendar · C Campaigns · E Results · M Market · B Brain · R Pillars · N Channels · L Library · S Settings. ⌘K also finds Team, Autopilot and every account settings page, and old names ("home", "today", "rubrics").
