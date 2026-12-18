# What Sam applied to UzTech (UzTech SMM Management.xlsx)

Source: Sam's spreadsheet, built in Sep 2026 after the Edfix SMM course. Read 18 Dec 2026. It's the best evidence of what a real founder-run SMM system looks like, and where it breaks.

## The 10 sheets

| Sheet | What it holds | Product mapping |
|---|---|---|
| 00 Brief | team/mission/vision, start date, geography, 6 activity types, seasonality; 3 audience segments (who + what they look for), barriers to joining; positioning (why us), tone of voice, content language (Uzbek Latin, tech terms in English), **"what we never do"**; ecosystem (similar communities, what we have that they don't); goals A–D, main KPI (offline attendance, not followers); brand colours/fonts/assets; channels with roles; who has access; **approver**; who films/edits; **weekly publishing rhythm** | Brand brain (incl. never-rules, KPI, rhythm, channel roles, approver) |
| 01 Rubrikator | 21 rubrics: ID, name, channel, goal, posts/month, content, main format, alt format, reference, active | Rubrics (+ alt format, active flag) |
| 02 Sozlamalar | dropdown lists: channels, formats, **goals** (reach, engagement, trust, awareness, traffic, value, community growth), idea statuses (backlog, planned, used, rejected), **idea sources** (team idea, member request, meetup feedback, comments, trend, other team, analytics), event types/statuses, roles, task types | Code constants |
| 03 G'oyalar banki | idea bank: date, idea, rubric, format, goal, source, reference, status, used date, who proposed | Ideas = content items in status `idea` + `source` field |
| 04 Kontent plan | number, weekday, date, content, rubric, format, **production checks (article, design, ready, posted)**, **per-channel format** (Telegram: Post + Stories, Instagram: Post, YouTube: Shorts) | Content items + channel variants + checklist |
| 05 Tadbir g'oyalari | event pipeline: name, type, topic, speakers, contact, date, venue, partner, expected attendees, needs, status, owner | **Campaigns** (event → content chain) |
| 06 YouTube | episode pipeline: edit, thumbnail, title, description, timestamps, tags, resources, owner | Later (YouTube item fields) |
| 07 Oylik hisobot | 32 monthly metrics by channel (subscribers, reach, ER, reactions, forwards, attendance, best/worst post) | Later (reports) |
| 08 Ish hisoboti | work output counts (reels, edits, designs, texts, articles…) plan vs fact | Later |
| 09 Jamoa KPI | per-person task log: role, task type, count, hours, deadline kept, quality 1–5 | Later (teams) |

## Insights for the product

1. **Communities run on events.** Rubrics R01–R09 are one meetup chain: announce → stories → Instagram → reminders → recap → materials → takeaways poll → vibes reel → YouTube recording post. A "campaign → content chain" feature matches this exactly.
2. **"What we never do" already exists** in Sam's own brief (no politics/religion, no job or visa promises, no "guarantee", no photos without consent, no fake numbers, no clickbait, no criticising other communities). That confirms never-rules as a first-class brand brain field.
3. **One idea, several channel formats.** The plan row carries a per-channel format, so the data model needs channel variants per item (we have `parent_id` adaptations).
4. **Ideas have sources.** Member requests, meetup feedback and comments are inputs, which fits input-first drafting.
5. **The system is set up but barely used.** The content plan has 3 rows, the idea bank 2, the event list 2, and reports are empty. *(Observation from the file; confirm with Sam before using it in the pitch.)* If true, it's the strongest pitch evidence: "I built the textbook 10-sheet system for my own community. It stayed empty, because sheets don't do the work."
6. **Tone of voice example** (for seeding UzTech's brain): informal and sincere, "choyxona" tone, always "we", humble, ends with thanks, no clickbait.
