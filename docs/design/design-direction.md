# Postbrain design direction (v2: "Studio Pro")

Sat 19 Dec 2026, 02:45. **v1 "Sticker Studio" was rejected as too childish** (rounded display font, tilted stickers, lime, praise stickers). v2 follows Sam's references: Tasklify (app), Active, Trickly, Deflexai, Ticketapp (landing). Status: proposed, on the design canvas for review.

## Principles
- Professional first: neutral warm greys, white panels, black buttons, crisp Inter Tight + Inter.
- Playful only in details: soft coloured status and rubric pills, avatars, a gradient AI icon (orange → pink), one tilted "being dragged" card, an orange glow at the top of the landing page, the highlighted headline phrase.
- Real product UI is the illustration (floating cards and a product shot), never stickers or mascots.

## Tokens (v2)
```
frame #EFEEEA   panel #F8F7F5   card #FFFFFF   border #E7E5E0   landing bg #F6F5F2
ink #111111 (primary buttons)   muted #6B6A66   accent orange #FF5A1F (small accents only)
AI icon gradient #FF8A3D → #FF3D6E
status:  Idea #F1F0ED/#4A4945 · Drafting #EFEAFE/#5B3FC4 · In review #FFEDE5/#B23D0C · Scheduled #E6F0FF/#1F57B8 · Published #E5F6EC/#18794E
rubrics: Recap #FFF4D6/#7A5600 · Announce #FFE9EE/#A8264B · Events #E6F0FF/#1F57B8 · Article #EFEAFE/#5B3FC4 · Reminder #FFEDE5/#B23D0C · Tools #E5F6EC/#18794E
fonts: Inter Tight 600–700 (headings), Inter 400–600 (UI). Both pass the Uzbek ʻ / Ўў Ққ Ғғ Ҳҳ check.
radius: 10 (controls) · 14 (cards) · 18–22 (panels, bento) · pills full
```

## Layout
- App (Tasklify): sidebar on the grey frame (brand switcher, search, grouped nav, user card) · main content in an inset rounded panel · breadcrumb top bar with avatars + black CTA · AI banner · stat cards · view tabs (Board, Calendar, List) · board columns with status pills.
- Landing (Active/Trickly): glass nav · "New" pill · big Inter Tight headline with one tinted phrase · check row · black + white CTAs · floating product cards · product shot · first brands · bento features with mini UI · numbered how-it-works with orange rule · comparison table · pricing with dark middle card · FAQ grid · dark CTA band · giant gradient wordmark footer.

---

## Archive: v1 "Sticker Studio" (rejected)


Sat 19 Dec 2026, 02:00. Synthesis of `research/design/` (landing, app, components, brand: ~120 references, most viewed as images). Status: **proposed, waiting for Sam's review on the design canvas.**

## Idea in one line

Real pieces of the product (a Telegram post, three drafts, a learned rule, a calendar) shown as **tilted die-cut stickers on a warm paper desk**. The product is the illustration. Playfulness lives in stickers, chips, squiggles and copy; the grid, type and spacing stay disciplined.

## Decisions (and conflicts resolved)

| Topic | Decision | Why |
|---|---|---|
| Background | warm paper `#FBF8F3`, cards white | all four reports; matches Sam's light references |
| Main buttons | near-black ink pills `#1D1A17`, white text | Sam's refs 5, 8, 9; white on coral fails contrast |
| Brand colour | tangerine `#FF6A2B`, always with ink text | warm, not blue/purple; logo dot, sticker shadows, highlights |
| AI colour | **lime highlighter** `#D4F75A` (ink text) | components report; replaces the generic AI-purple ✦. App report proposed lilac; lime wins because it's ownable and matches the logo swipe |
| Pastels | butter, lilac, anor (pomegranate pink), sky, mint, clay: rubrics and statuses | fixed named set, no free colour picker |
| Display font | **M PLUS Rounded 1c 800** | rounded = friendly; renders Uzbek ʻ and Ўў Ққ Ғғ Ҳҳ correctly. Nunito rejected: its ʻ renders with a gap ("O ʻ zbek") |
| UI / body font | **Onest** 400–700 | passes the Uzbek glyph test; warmer than Inter |
| Numbers / meta | IBM Plex Mono 500 | counters, dates, character limits |
| Radius | 10 / 14 / 18 px, pills fully round; tiles 24–28 px | soft but not bubbly |
| Sticker shadow | 1.5 px ink border + `3px 3px 0` ink offset shadow | only on: primary CTA, the chosen draft, stickers. Everything else gets a soft shadow |
| Status = shape + colour | Idea butter, Drafting lilac, In review anor, Scheduled sky, Published mint | never colour alone |
| Icons | Lucide on small pastel tiles | already installed |
| Stickers | flat, thick ink outline, brand fills; Uzbek praise: "Zoʻr!", "Qoyil!", "Ketdik!" | one cluster per screen max |
| Hand-drawn marks | squiggles and arrows as SVG paths | no handwriting font supports Uzbek |
| Logo | lowercase **postbrain** wordmark, lime highlighter swipe behind "brain", tangerine dot | no literal brain icon (cliché) |
| Copy | lead with "learns your voice from your edits", not "brain" | Notion's current tagline is "A shared brain for your team" |
| Motion | 150–220 ms, `motion-safe:` only; confetti only for milestones | reduced-motion respected |

## Tokens

```
--background #FBF8F3   --sidebar #F4EFE7   --card #FFFFFF    --border #E8E1D6
--foreground #1D1A17   --muted-fg #6B635A
--primary #1D1A17 (fg #FFFFFF)             --brand #FF6A2B (fg #1D1A17)
--ai #D4F75A (fg #1D1A17)  --ai-soft #F3FCD2  --ai-line #7E9F12

pastel bg / text (all text pairs ≥ 4.5:1)
butter #FFF0B3 / #6B4E00     lilac #E9E3FF / #4B2FB8     anor #FFDCE3 / #9C1C3E
sky    #DDEEFF / #0B4F8A     mint  #D6F5E3 / #146B3A     clay #F6E1D3 / #7A3A12
```

## Screens

- **Landing:** nav → hero (headline with lime-highlighted word + tangerine squiggle, 4 floating stickers) → first brands → problem → 3 tilted steps → pastel bento → vs ChatGPT / vs hiring → pricing → FAQ → dark CTA band with stickers → giant wordmark footer. Real first users only, live sign-up count from the DB, no invented numbers.
- **App:** sidebar with brand switcher and pastel icon tiles; Plan (month + board, AI ideas as dashed lime "ghost" chips with Accept all / one by one); item editor (details rail · work area with raw notes → 3 option cards → rule card · live Telegram preview); Brand brain (Rules tab first); onboarding one question per screen.
- **Build:** Shadcn primitives restyled with these tokens; coss ui recipes (same Base UI + Tailwind stack) for structure.
