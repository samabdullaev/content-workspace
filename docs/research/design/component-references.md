# Component references and the Postbrain component kit

Researched 19 Dec 2026. Scope: components and micro-patterns (core screens: `../design-references.md`). **[seen]** = image or screenshot viewed; **[text]** = page read only. Brief: playful but professional; not blue, serif or dark; Shadcn (Base UI) + Tailwind.

---

## 1. References

Format: what it shows → what to borrow → how to build it.

### AI interaction
1. **Notalx Suggestions** [seen], https://dribbble.com/shots/26228646-Notalx-Dashboard-AI-SAAS-Writing-Suggestions-Page. Cards with a category dot, an inset before/after diff (red strike, green insert) and a footer of Dismiss / Go to file. Borrow the inset diff and footer strip; nine identical cards make a wall. Build: `Card` + inset `div bg-muted rounded-lg` + `CardFooter bg-muted/50`, with `<del>`/`<ins>` for the diff.
2. **Tag Selector** [seen], https://dribbble.com/shots/26339563-Tag-Selector-Component. AI "✦ Suggestion" chips are **dashed with a +**. This is the cheapest "AI proposes, you accept" pattern; use it for hashtags and rules. Build: `Badge variant="outline" border-dashed`, which turns solid on click.
3. **Chat Card Suggestion** [seen], https://dribbble.com/shots/27736478-Chat-Card-Suggestion. Option cards; those still generating show **skeleton bars inside the card**. Borrow for variant cards (`Skeleton` until the stream starts). Skip the dark styling.
4. **Suggestion Input Card** [seen], https://dribbble.com/shots/27103505-Suggestion-Input-Card-Component. A calm selected pill: tint plus ring dot.
5. **AI Elements Reasoning + Shimmer** [seen], https://elements.ai-sdk.dev/components/reasoning, https://elements.ai-sdk.dev/components/shimmer. "Thought for 3 seconds ⌄" collapses when streaming ends; a light shimmer sweeps across text. Borrow both nearly as is. The banner says it is moving into shadcn/ui.
6. **AI orbs** [seen], https://dribbble.com/shots/24807119-Loader-for-gen-AI-interface-by-Milkinside, https://dribbble.com/shots/26553082-AI-Agent-Thinking-Mode. Glowing orbs on black. **Anti-reference:** dark and generic.
7. **AI Voice Tone Selector** [seen], https://dribbble.com/shots/26261099-AI-Voice-Tone-Selector. Voice cards with a name and one-line description, in a carousel that hides choices. Borrow the card content; build it as a `RadioGroup` grid instead.

### Post previews
8. **Telegram channel web view** [seen], https://t.me/s/telegram. White bubble (~12px radius, tail) on a green wallpaper, channel name in blue, link preview with a 3px left bar, and "3.28M 👁 00:12" bottom-right. Build: `Card rounded-xl rounded-bl-sm`, `blockquote border-l-[3px]`, flat `#DCE8C8` backdrop.
9. **Correo Create Post** [seen], https://dribbble.com/shots/17931019-Correo-Create-Post. Editor on the left; previews grouped and collapsible per platform ("Facebook · 2 posts ⌄").
10. **Pastis composer** [seen], https://dribbble.com/shots/27932123-Pastis-Create-Schedule-Social-Posts-Flow-Animation. A "522/4000 ✓" counter chip and an orange "Reschedule" split button.
11. **LinkedIn post mockup** [seen], https://dribbble.com/shots/23904760-Free-LinkedIn-Page-Post-Mockup-PSD-2024. Exact anatomy (header, "2d • Edited • 🌐", hashtags, reactions, Like / Comment / Repost / Send). Use it as the checklist for our preview.
12. **X thread cards** [seen], https://dribbble.com/shots/26181070-Preview-SMS-Social-Media-Post-Feature-Refinement. A "#2 · 222/280" chip per part, dashed dividers, and Copy that becomes "Copy to Clipboard" on hover.
13. **Publer composer** [seen], https://dribbble.com/shots/27046093-Composer-concept-at-Publer. **Insert / Replace** under each AI answer, plus a chip row (Media, AI Assist, Signature). Borrow those accept verbs.

### Calendar, kanban, badges, tags
14. **Quelt calendar** [seen], https://dribbble.com/shots/26196755-Quelt-Content-Calendar-Page. Today in a **lime circle**, hatched past days, cards with thumbnail, time, a stack of platform icons and a "Scheduled" pill.
15. **Spreadsheet calendars** [seen], https://dribbble.com/shots/24789256-Content-Calendar, https://dribbble.com/shots/24156189-Social-Media-Content-Calendar. Pastel status pills read instantly; the layout is clunky.
16. **Kanban Board Cards** [seen], https://dribbble.com/shots/25156811-Kanban-Board-Cards. Date chip tinted by urgency (blue → amber → red).
17. **Mono kanban card** [seen], https://dribbble.com/shots/27879374-Kanban-Card, and **slothUI** [seen], https://dribbble.com/shots/24477762-slothUI-World-s-Laziest-Design-System-SaaS-Kanban-DashboardUI. A mono meta row ("QUEUED · 0/8") and a dashed "+ Add" ghost card.
18. **Typefully** [seen], https://typefully.com. **Mono tags on soft tints** ("milestone" green, "in review" peach) and an orange Schedule split button. The best "pro but fun" tag style I saw.
19. **Linear** [seen, small], https://linear.app. A status glyph for each state (dashed, empty, half, check), so status never relies on colour alone.

### Onboarding
20. **Zalado** [seen], https://dribbble.com/shots/26627877-Zalado-Onboarding. Answer chips; the selected chip is **lime with dark text**; "You can change this later".
21. **Health questionnaire** [seen], https://dribbble.com/shots/27831397-Health-app-questionnaire. The key phrase in bold, radio cards, and progress shown as **topic pills** ("Fatigue 1/2"). Also https://dribbble.com/shots/22995446-Form-progress-pills [seen, GIF frame].
22. **Family "Family Values"** [text], https://benji.org/family-values. Button labels morph ("Continue → Confirm"), only the changed words animate, tabs slide toward the tapped tab, and confetti only after a key step.

### Empty states, toasts, command, galleries
23. **Empty State Card** [seen], https://dribbble.com/shots/26408181-Empty-State-Card; **V7 empty states** [seen], https://dribbble.com/shots/27217589-V7-Settings-Empty-states. Illustration, title, one sentence, one CTA.
24. **Toast statuses** [seen], https://dribbble.com/shots/24584393-Toast-notifications-Statuses. Dark toasts with two text actions; keep the actions, make them light. **Sonner** [seen, page], https://sonner.emilkowal.ski, is Shadcn's toast: restyle it.
25. **Command Menu** [seen], https://dribbble.com/shots/26707604-Command-Menu. Scope and filter chips, plus a **footer of keyboard hints**.
26. **coss ui** [seen], https://coss.com/ui, https://coss.com/ui/chat, https://coss.com/ui/particles. Built on Base UI + Tailwind (our stack), with 531 recipes. Take the structure, not the neutral grey look.
27. **Fancy Segment Control** [seen], https://dribbble.com/shots/25382987-Fancy-Segment-Control; **UnifiedUI tabs** [seen], https://dribbble.com/shots/25681273-UnifiedUI-Tab-Segmented-control-component. Mono segments that lead with an emoji, and a raised thumb; solid-fill tabs look loud.
28. **Aceternity vanish input** [seen], https://ui.aceternity.com/components/placeholders-and-vanish-input. Rotating example prompts; use them in Capture, but skip the particle "vanish".
29. **Magic UI Confetti** [text], https://magicui.design/docs/components/confetti. Wraps canvas-confetti (`disableForReducedMotion`).

### Brand
30. **Eventrise stickers** [seen], https://dribbble.com/shots/27332360-Eventrise-Sticker-Pack-v2. Thick plum outline, saturated fills, grain, a coloured die-cut edge. **Closest to Postbrain's feel.**
31. **Webstacks stickers** [seen], https://dribbble.com/shots/24885085-Sticker-Set. B2B in-jokes ("Ship it", a "LFG ↵" keycap). Professionals use stickers when the jokes are about the work.
32. **Creative Pain stickers** [seen], https://dribbble.com/shots/23985842-TCP-Sticker-packs. 3D comic lettering: the ceiling, too loud.
33. **Gumroad** [seen], https://gumroad.com. One pop colour (pink) with ink outlines on off-white.
34. **Duolingo design** [seen], https://design.duolingo.com. Chunky characters and the button "lip"; borrow the lip at low strength.
35. **Honk** [seen, landing still only], https://honk.me. Huge rounded bubbles and a 3D avatar in a ring. I could not see their sticker set (it is in a video).
36. **Mascots** [seen], https://dribbble.com/shots/27049811-Lindris-Rive-Animated-Mascot, https://dribbble.com/shots/27610768-LUMENIX-Mascot-Expressions-Character-Design. Full-body mascots are too consumer for us.
37. **Brain logos** [seen], https://dribbble.com/shots/24915321-Linkedmind-Brand-Identity-unused, https://dribbble.com/shots/26854137-Minimal-modern-Brain-logo-marks. A cliché: **avoid a literal brain**.
38. **Playful wordmarks** [seen], https://dribbble.com/shots/26349717-Woodi-Custom-Playful-Wordmark, https://dribbble.com/shots/27889482-Playful-Wordmark-Bold-Rounded-Typography-Logo-Minimalist-Logo. A wordmark plus one quirk is enough.

Set aside after viewing: https://dribbble.com/shots/27375361-AI-Content-Repurposing-Studio (generic purple AI), https://www.raycast.com (dark), https://pitch.com (purple gradient), https://www.notion.com (only its restraint is useful).

---

## 2. Postbrain component kit (spec)

### Tokens

| Token | Hex | Use |
|---|---|---|
| `--background` | `#FBF8F3` | warm paper, not white |
| `--card` | `#FFFFFF` | surfaces |
| `--foreground` (ink) | `#241530` | text and outlines (plum-black; 16.2:1 on paper) |
| `--muted-foreground` | `#6B6177` | secondary text (5.5:1) |
| `--border` | `#E9E2D8` | warm hairline |
| `--primary` (tangerine) | `#FF6B3D` | brand pop. **Ink text on it** (6.1:1), Gumroad-style, never white (2.8:1 fails) |
| `--primary-strong` | `#C7401C` | tangerine as text or links (5.0:1 on white) |
| `--ai` (lime) | `#C6F432` | everything AI: highlights, suggestions, "today". Ink text on it (13.4:1) |
| `--ai-soft` | `#EEF9D0` | AI tint background; text `#3F5A00` |
| lilac / butter | `#E9E1FF` / `#FFF1B8` | sticker and tag accents only |

- **The concept: lime is the "highlighter".** AI output is marked the way you would mark a page with a highlighter. This replaces the cliché purple ✦ gradient.
- **Radius:**
  - 12px for cards (`--radius: 0.75rem`).
  - 10px for buttons and inputs.
  - Fully rounded (`rounded-full`) for pills and chips.
  - 20px for dialogs and sheets.
- **Shadow:** surfaces get a hairline only. Raised items (dragging, popovers) use `0 1px 0 rgb(36 21 48/.06), 0 4px 14px -4px rgb(36 21 48/.14)`.
- **Fonts (each checked with fontTools against ʻ U+02BB and Ўў Ққ Ғғ Ҳҳ):**
  - **Onest** (UI, pass).
  - **Nunito** 800 (display and stickers, pass).
  - **IBM Plex Mono** (tags, counters, keyboard hints, pass).
  - These failed the check: JetBrains Mono, Rubik, Bricolage Grotesque, Comfortaa, Geologica, Wix Madefor, Space Grotesk, Plus Jakarta Sans.
  - Montserrat Alternates passes and is an option for the wordmark.
- **Sizes:** body 14/20; labels 13; mono meta 12; card titles 15/600; page titles 24/700 Onest.
- **Icons:** Lucide (the Shadcn default), stroke 1.75, 16px in UI and 20px in navigation.

### Components

- **Buttons (`Button`):**
  - **Primary:** tangerine fill, ink text, `shadow-[inset_0_-2px_0_rgb(36_21_48/.25)]` (a Duolingo lip at 30% strength), and `active:translate-y-px active:shadow-none`.
  - **Secondary:** white with a border.
  - **AI action:** a lime fill with a ✦ icon (Lucide `Sparkles`).
  - **Morphing label:** the label changes for each state ("Schedule" → "Scheduling…" → "Scheduled ✓"), with only the changed part animating (Family).
- **Inputs (`InputGroup`, `Textarea`):** white, 10px radius, a 2px **lime** focus ring (`ring-[#C6F432]`), and a mono counter chip inside the corner ("522/4096 ✓", turning amber near the limit).
- **Tabs and segmented controls (`Tabs`, `ToggleGroup`):**
  - A paper-grey track (`#F3F0EA`) with a white raised thumb that slides (Base UI indicator).
  - View switchers may lead each segment with an emoji (🗓 Month · 🗂 Board · 📋 List).
- **Status badges (`Badge`):** a tint background, darker text and a **shape glyph** (Linear):
  - Idea `◌` `#F3F0EA`/`#5F5868`.
  - Draft `○` butter `#FFF6D6`/`#8A5A00`.
  - In review `◐` lilac `#F1ECFF`/`#5B3FC4`.
  - Scheduled `◷` peach `#FFF1E8`/`#B23A14`.
  - Published `●✓` `#E8F6EE`/`#1F7A45`.
  - Failed `!` `#FDECEC`/`#B42318`.
- **Tags:** IBM Plex Mono 12, lowercase, tint plus `rounded-md` (Typefully). Users choose a tag colour from the five tints.
  - **AI-suggested tags** are dashed outline chips with `+` (Tag Selector). Accepting one turns it solid with a 150ms scale-in.
- **Calendar cell:** the date sits top-left. **Today has a lime circle** (Quelt), and past days have a faint diagonal hatch (`bg-[repeating-linear-gradient(...)]`).
  - **Event chip:** a 6px platform-colour dot, the time in mono, and a truncated title, with the card tinted by status. Telegram `#229ED9`, LinkedIn `#0A66C2`, Instagram `#E1306C` and X `#000` are kept only as platform dots.
- **Kanban card (`Card`):**
  - A title of 2 lines at most.
  - An urgency-tinted date chip.
  - A mono meta row (`TG · LI · 0/3 checks`).
  - An "Add" ghost card with a dashed border.
  - While dragging: `rotate-1` and the raised shadow.
- **AI suggestion inline card:**
  - A lime left bar (`border-l-4 border-[#C6F432]`) on `--ai-soft`.
  - A ✦ label: "Brand brain suggests".
  - An inset diff box (Notalx).
  - Footer actions **Insert / Replace / Dismiss** (Publer), all in reach of the keyboard (`⌘↵` accept, `Esc` dismiss).
  - Dismiss shows a Sonner "Dismissed · Undo".
- **Variant cards (2–3 outputs):**
  - A `RadioGroup` of cards in a grid, labelled "A / B / C" in a mono corner chip, with a hook preview of 4 lines at most and "Why this works" in muted text.
  - The selected card gets a 2px ink border and a lime check sticker in the corner.
  - Each card shows a `Skeleton` until its stream starts, and cards fill in one after another.
- **Thinking and streaming:**
  - Shimmer text naming the actual step ("Reading 12 past posts…", "Applying 4 rules…").
  - It collapses to "✦ Thought for 6s ⌄" (AI Elements Reasoning).
  - Streamed text gets a blinking lime caret.
  - **No orbs.**
- **Post previews:** pixel-honest anatomy per platform (see #8 and #11), wrapped in a neutral frame with a platform tab bar (`Tabs`) and a "Copy" button that turns into "Copied ✓".
  - Telegram is the default tab. Its preview has a bubble, a view counter and the time.
- **Onboarding:**
  - One question per screen, with the key phrase in bold.
  - Answers are chips (multi-select) or radio cards (single). The selected item is **lime with ink text** (Zalado).
  - Progress is shown as topic pills ("Platform ✓ · Audience 1/2 · Voice").
  - Every screen says "You can change this later."
  - **Voice picker:** a grid of 3–6 cards. Each has a name, a one-line description and a **sample sentence in that voice**, in Uzbek or English to match the user.
- **Checklist (getting started):**
  - A `Progress` ring plus `Item` rows.
  - When a row is done, its text strikes through over 200ms and a small sticker appears.
  - When everything is done, it collapses to a single "All set ✓" pill.
- **Empty states (`Empty`):** a sticker (100px), a 16/600 title, one sentence and one primary button. Example: "No ideas yet. Capture one — even a half-thought counts."
- **Toasts (Sonner):** light, a white card with a 4px left bar in the status colour, and a text action (Undo / View).
  - **Publish success** uses a tangerine bar plus a randomly chosen sticker ("Zoʻr!").
- **Celebrations:** confetti only for milestones: first post published, a 7-day streak, onboarding finished.
  - It uses the five brand colours and `disableForReducedMotion: true`.
  - Smaller wins get a sticker toast instead.
- **Command palette (`Command`):** scope chips (All / Ideas / Posts / Rules), mono shortcut `Kbd`s, and a footer hint bar (↵ open · ⌘↵ new · Esc close).
- **Tooltips:** ink background `#241530`, white 12px text, 8px radius, and a `Kbd` inside when there is a shortcut.

**Motion rules:**
- 150–220ms, using `cubic-bezier(.2,.8,.2,1)`.
- Tab thumbs slide; nothing teleports.
- Wrap every non-essential animation in Tailwind `motion-safe:`, and give `motion-reduce:` a plain fade or nothing. Shimmer, the caret blink and confetti all respect `prefers-reduced-motion`.

---

## 3. Logo, wordmark and sticker directions

1. **"Highlighter" wordmark.**
   - Lowercase **postbrain** in Onest 800 or Nunito 900, in ink.
   - A slightly rotated lime highlighter swipe sits behind "brain".
   - The app icon is "pb" on a lime swipe.
   - It ties straight into the lime-means-AI system. **Recommended.**
2. **Post-it "p".**
   - A tangerine square with a folded corner (post as a note), with an ink lowercase "p" whose counter (the hole in the letter) is a speech bubble.
   - It works as a favicon, a sticker and the Telegram channel avatar.
   - The wordmark is plain Onest beside it.
3. **Burst wordmark.**
   - "postbrain" in rounded type, with three little "idea" dashes bursting off the "i" (MENOM-style).
   - The dashes animate once on load and become the loading glyph.
   - It is the most playful of the three; check it at 16px.

All three avoid a literal brain (#37), and none uses blue.

**Sticker and illustration direction:**
- **Style:** Eventrise-style (#30). Flat shapes with a 3px ink `#241530` outline, fills from tangerine, lime, lilac and butter, a subtle grain, and a white die-cut edge.
- **About 12 stickers** across three groups:
  - Uzbek-first praise: "Zoʻr!", "Qoyil!", "Barakalla", "Ketdik!" (these use U+02BB, so set them in Nunito).
  - Work jokes: "Shipped", "Hook ✓", "Draft #7", "Posted at 9:00".
  - Objects: a paper plane (Telegram nod), a pencil, a bolt, a coffee cup, a sparkle.
- **Optional mascot "Miya"** ("brain" in Uzbek):
  - A soft lime blob with two dot eyes and no body. It appears only in empty states, onboarding and celebrations, never in working UI.
  - It is like Duolingo at about 20% strength.
- **Format:** spot illustrations reuse the sticker style at 100–160px. Ship them as SVG so they stay sharp and small.

**Before committing, test:**
- Lime `#C6F432` on paper for any non-text use; it needs an ink outline to show.
- Tangerine and lime together on a calendar of 30 or more chips (it may get loud; lower the tint values to 15%).
