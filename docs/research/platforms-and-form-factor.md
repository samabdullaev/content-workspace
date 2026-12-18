# Platforms, form factor and AI video: research for the 48h MVP

Researched 18 Dec 2026. Facts are from the Sources pages; anything marked **(unverified)** comes from third-party pages or could not be confirmed on a primary source.

## A. Publishing feasibility per platform

| Platform | Can our app post for users? | Review / gating | Ship in 38h? |
|---|---|---|---|
| Telegram channels | Yes, through a bot the user adds as channel admin | None. Create a bot with BotFather | **Yes, natively** |
| LinkedIn personal profile | Yes, `w_member_social` through the "Share on LinkedIn" product | Self-serve: add the product in the Developer Portal | **Yes, natively** (about 2–4h of OAuth work) |
| LinkedIn company page | Community Management API | Application plus review. Legal entity required. No published timeline | No |
| X | Yes, through OAuth 2.0 user context | Pay-per-use. No approval step, but needs a card and credits | Yes, if you pay. Low priority |
| Instagram | Yes, for professional (Business/Creator) accounts | No review for accounts you own or manage. Advanced Access and App Review are needed for other people's accounts | Demo on own account only |
| YouTube | Yes, `videos.insert` | Default quota is enough. Google OAuth verification is needed for the sensitive scope (unverified) | Possible, low priority |

**Telegram Bot API.** Bot API 10.5 is the current version (22 Nov 2026). Limits: about 1 msg/s per chat, 20/min per group, about 30/s bulk. Bots can send files up to 50 MB, or up to 2000 MB through a self-hosted local Bot API server. To post in a channel, the bot must be a channel administrator. Ayrshare's docs describe this ("user who adds @AyrshareBot as an administrator of their channel"). The exact `can_post_messages` wording in the Bot API reference was not re-read. Make Telegram the first publishing target.

**LinkedIn.**
- *Personal profile:* The Share on LinkedIn doc says: "navigate to the Products tab, and add the Share on LinkedIn product which will grant you `w_member_social`." It needs no review. Limits are 150 requests per member per day and 100k per app per day.
- *Company pages:* These need the Community Management API. It is "only available to registered legal organizations for commercial use cases" with a verified website and domain, and must be the only product on its app. The Development tier allows 500 calls per app per day. The Standard tier needs a second application with a screen recording. **No official approval time is published.** Developer anecdotes say weeks (unverified). Not feasible in 38h.

**X.** The official pricing page says "No subscriptions—pay only for what you use." Post: Create costs **$0.015**, or **$0.20 if the post contains a URL**. New accounts get $20 in credits after a first purchase. The page lists no free write tier, so the old free tier of about 500 posts a month is gone.

**Instagram (Graph API content publishing).** Requires a professional account. The Instagram Login permission is `instagram_business_content_publish`. The limit is 100 API-published posts per 24h. Media must be at a public URL when published. Reels use `media_type=REELS`. Meta's App Review page says no review is needed when "my app is only for a business I own or manage" (Standard Access). Serving accounts you don't manage needs Advanced Access, App Review (including a screen recording) and Business Verification. **So it works for the founder's own account in the demo, but not for real customers until review is done.**

**YouTube Data API.** The current `videos.insert` page says uploads use a **dedicated Video Uploads quota bucket** with a default of **100 uploads per day per project**. The Quota & Compliance Audits page now says: "Videos uploaded with the `videos.insert` method from unverified API projects **aren't restricted to private** viewing mode." An audit is only needed for more quota. Shorts have no separate API: a vertical video of 3 minutes or less is classified as a Short (Shorts rule not re-verified). The `youtube.upload` scope is sensitive, so production use still needs Google OAuth app verification.

### Unified posting APIs

| Service | Telegram? | Pricing | Free tier | Notes |
|---|---|---|---|---|
| **Zernio** (formerly Late / getlate.dev, same API) | Telegram is listed under *messaging*. Publishing list: IG, FB, Threads, TikTok, YouTube, LinkedIn, Pinterest, X, Bluesky, Google Business | Usage-based: accounts 1–2 free, 3–10 at $6 per account per month, then $3, then $1 | 2 accounts, no card needed | Cheapest per account. Telegram channel publishing unverified |
| **Upload-Post** | Telegram is listed among 22 networks. Not confirmed on the Free plan | Free / Basic $16–24 / Pro $33–50 (white-label) / Advanced / Business. The page is inconsistent | 2 profiles, 10 uploads per month | White-label from Pro |
| **Ayrshare** | **Yes.** The user adds @AyrshareBot as channel admin. Recommended limit is 25 posts per day | Premium $149/mo (own accounts). Launch $299/mo (up to 10 user profiles, 28-day free trial). Business $599/mo | Trial only | Most mature. Expensive |
| **Postiz** | **Yes** (`"__type": "telegram"`) | Cloud about $29–99/mo (unverified). Self-hosting is free | 7-day trial (unverified) | Open source. Public API: 100 create-post requests per hour (cloud). Hosted MCP (unverified) |
| **Buffer API** | Not listed | Every plan, including Free (relaunched 27 May 2026) | Yes | Official MCP. Built for a user's *own* account, not as a SaaS backend |

**Recommendation (A):**
- **Ship in 38h:**
  1. Native Telegram publishing to channels. The bot is added as admin and posts through `sendMessage`/`sendPhoto`.
  2. Native LinkedIn personal-profile posting (Share on LinkedIn, self-serve).
  3. For everything else, use **"copy + open"**: copy the finished text or media and deep-link to the platform.
  4. Optional: if the demo needs Instagram, X or YouTube posting, connect **Zernio's free tier (2 accounts)** or **Upload-Post Free** and post to the team's own accounts.
- **After the hackathon:** start Meta App Review and Business Verification, and the LinkedIn Community Management application, in the first week, because neither has a known turnaround. Then choose between Zernio (per-account pricing fits 1–3 brands per user) and Ayrshare (more mature, but $299+/mo) based on real usage.

## B. Form factor: app, MCP, skills, or hybrid

**Where MCP stands (Dec 2026):**
- **Claude:** Custom remote MCP connectors are available "for users on Free, Pro, Max, Ultra, Team, and Enterprise plans." "Free users are limited to one custom connector."
- **ChatGPT:** OpenAI's help article (updated this week) says full MCP apps and developer mode are "available for ChatGPT Business and Enterprise/Edu customers on ChatGPT web." A Oct 2026 community post says the "developer mode" toggle was removed (Plugins → Add → Create MCP App), but consumer-plan (Plus/Pro) write access is **unclear/unverified**. Separately, the **ChatGPT app directory** (Apps SDK, which is MCP-based) has accepted submissions since 17 Dec 2025, with OpenAI review. That is the route to Free and Plus users, but it is not achievable in 38h.
- **Agent Skills:** an open standard (agentskills.io). Anthropic donated it to the Agentic AI Foundation and says 70+ platforms have integrated it, including ChatGPT, Cursor, GitHub Copilot and VS Code. A "brand brain" exports to a `SKILL.md` folder at almost no cost.

**Products that ship both an app and an MCP server:** Notion (`mcp.notion.com/mcp`), Linear (`mcp.linear.app/mcp`) and Canva (`mcp.canva.com/mcp`) are all listed as Claude connectors. Buffer ships an official MCP alongside its app and API. Postiz includes a hosted MCP (unverified). Typefully has only community-built MCP servers. In every case, **the app is the system of record and the MCP server is an extra way in.**

**Trade-offs:**

| | Web app | MCP / skill only | Hybrid |
|---|---|---|---|
| Monetization | Subscriptions, standard SaaS | Hard: no in-chat billing, so you need your own paywall anyway | App subscription. MCP is a retention feature |
| Retention | Calendar and review queue build habit | Weak, easy to swap out | Strong |
| Moat | Brand brain, history, performance data | A markdown file is trivially copied | Data and workflow |
| Discoverability | SEO, Telegram | Directories need review | Both |

Statuses, calendars and multi-brand switching are visual workflows that chat handles poorly. Drafting in a brand voice fits chat well.

**Recommendation (B): hybrid.** The Next.js app is the system of record (brands, brand brain, rubrics, plan, drafts, statuses, publishing). Add a **small remote MCP server** that exposes the same data:
- `list_brands`
- `get_brand_brain`
- `list_rubrics`
- `get_plan(month)`
- `create_draft(brand, rubric, text)`
- `set_status`

Expose it as a Next.js route handler (MCP Streamable HTTP, e.g. via the `mcp-handler`/Vercel MCP adapter, unverified package name). Use bearer-token auth for now. The demo: in Claude, "draft this week's posts for brand X" → the drafts appear in the app's review queue → approve → publish to Telegram. This shows "business inside AI agents" for the Delever challenge. Also add a one-click "Export brand brain as Agent Skill (SKILL.md)" button. **Feasible in 38h:** the app plus a 4–6 tool MCP server, about 4–6h on top of the app. Not feasible: ChatGPT directory listing, or OAuth-compliant MCP auth (do that later).

## C. AI video for Reels/Shorts

**Higgsfield** has a **self-serve developer API**, separate from the consumer site. Setup: console.higgsfield.ai → top up → create a key (20 concurrent requests). There are Python and TypeScript SDKs, and billing is pay-as-you-go in USD with failed requests free. It gives access to 50+ models:
- *Video:* Seedance, Kling, Wan, MiniMax, LTX, PixVerse, Higgsfield DoP
- *Image:* Soul 2, Recraft, Ideogram, Grok

Listed starting prices:
- Soul 2: $0.0032 per image
- Kling 2.6: **$0.07 per second**
- Kling 3.0: $0.112 per second
- Wan 3.0: $0.20 per second
- Seedance 2.0: $0.93 per second

A 10-second Kling clip costs about $0.70–1.10.

**Alternatives:**
- **HeyGen API:** pay-as-you-go, no subscription needed, and no free API credits since Feb 2026. Avatar video costs about $0.017–0.067 per second (unverified, third-party). Better fit for talking heads; Uzbek lip-sync unverified.

**Is it realistic for founders' content?** Partly. Generated cinematic clips work for b-roll, hooks and product teasers. They don't replace a founder on camera, which is what builds trust on Reels and Shorts. Cost is fine. The risks are latency, unpredictable quality and prompt tuning time.

**Recommendation (C):** Include **one thin, clearly scoped feature**: "Generate a 5–10s b-roll clip for this Reel idea" through the Higgsfield API (Kling 2.6 for cost and speed). Run it asynchronously with a status badge, and show it on one rubric in the demo. About 2–3h of work if the key works on day one. Otherwise, generate **Reel scripts and shot lists** with Claude, which is the core value, and treat video as a stretch goal. Do not build avatars or editing pipelines in the MVP.

## Sources

- Telegram Bot FAQ (limits, file sizes): https://core.telegram.org/bots/faq
- Telegram Bot API (v10.5, local server 2000 MB): https://core.telegram.org/bots/api
- Ayrshare Telegram (bot as channel admin, 25 per day): https://www.ayrshare.com/docs/apis/post/social-networks/telegram
- LinkedIn Share on LinkedIn: https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin
- LinkedIn CM API migration guide: https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-api-migration-guide
- LinkedIn CM app review: https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review
- X API pricing: https://docs.x.com/x-api/getting-started/pricing
- X pay-per-use test (TechCrunch, Oct 2025): https://techcrunch.com/2025/10/21/x-is-testing-a-pay-per-use-pricing-model-for-its-api/
- Instagram content publishing: https://developers.facebook.com/docs/instagram-platform/content-publishing/
- Instagram app review: https://developers.facebook.com/docs/instagram-platform/app-review
- YouTube videos.insert: https://developers.google.com/youtube/v3/docs/videos/insert
- YouTube quota & compliance audits: https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits
- Ayrshare pricing: https://www.ayrshare.com/pricing/
- Zernio pricing: https://zernio.com/pricing · rebrand from Late: https://zernio.com/rebrand
- Upload-Post pricing: https://www.upload-post.com/pricing
- Postiz public API: https://docs.postiz.com/public-api · pricing: https://postiz.com/pricing
- Buffer API relaunch (27 May 2026): https://buffer.com/resources/buffer-api-is-here/ · Buffer MCP: https://developers.buffer.com/guides/integrations/mcp
- Claude custom connectors: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp
- ChatGPT developer mode / MCP: https://help.openai.com/en/articles/12584461-developer-mode-apps-and-full-mcp-client-support-in-chatgpt
- ChatGPT MCP community thread: https://community.openai.com/t/mcp-server-tools-now-in-chatgpt-developer-mode/1357233
- ChatGPT app submissions: https://openai.com/index/developers-can-now-submit-apps-to-chatgpt/
- Agent Skills to AAIF: https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation
- Anthropic MCP partners (Notion, Linear, Canva): https://www.anthropic.com/partners/mcp
- Typefully community MCP: https://npmjs.com/package/typefully-mcp-server
- Higgsfield API: https://higgsfield.ai/blog/higgsfield-api · help: https://higgsfield.ai/creator-hub/help-center/integrations/what-is-the-higgsfield-api
- Higgsfield API pricing (third-party): https://www.mindstudio.ai/blog/higgsfield-api-pricing-pay-per-use/
- HeyGen API pricing: https://help.heygen.com/en/articles/10060327-heygen-api-pricing-explained · https://www.heygen.com/api
