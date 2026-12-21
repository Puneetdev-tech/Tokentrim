# Build Log

> Note on timeline: Due to competing academic deadlines during the first half of the week, the core build, debugging, UI polish, and deployment were compressed into an intensive sprint starting Day 4. Zero-hour days and actual commit dates are logged honestly below without backdating.

## Day 1
2026-12-17
**Hours worked:** 0
**Shipped today:** Nothing shipped. Read through the Meterline assignment brief and mapped out the six MVP requirements, deterministic math constraint, and exact documentation checklist.
**Learned:** The first-pass automated review checks exact root filenames, word-count windows, and PII isolation just as strictly as the deployed app.
**Stuck on:** Competing college coursework and lab deadlines left no uninterrupted block to initialize the repository.
**Tomorrow:** Clear coursework backlog so I can start researching current provider rates.

## Day 2
2026-12-18
**Hours worked:** 0
**Shipped today:** Nothing shipped.
**Learned:** Skimming official provider pricing pages confirmed that prompt-caching write/read ratios and async batch discounts vary significantly across providers, so a single flat multiplier would produce inaccurate estimates.
**Stuck on:** Still tied up with academic submissions; underestimated how much risk I was creating by delaying the initial repo scaffold.
**Tomorrow:** Wrap up remaining commitments and begin the codebase.

## Day 3
2026-12-19
**Hours worked:** 0
**Shipped today:** Nothing shipped. Outlined the stack plan on paper (Next.js 15 App Router, TypeScript, Tailwind CSS v4, Supabase Postgres, Groq free tier for optional AI intake, and Resend for report emails) so the build sprint could move cleanly.
**Learned:** Delaying until Day 4 eliminated my buffer for multi-day git spread and left customer interviews tight against the deadline.
**Stuck on:** Did not start coding early enough in the week.
**Tomorrow:** Full-day build sprint to implement the cost engine, tests, API routes, UI, and engineering docs.

## Day 4
2026-12-20
**Hours worked:** 11
**Shipped today:** Built TokenTrim end to end in Next.js 15, TypeScript, and Tailwind CSS v4: deterministic cost engine (`src/lib/cost-engine.ts`) with sequential lever math (Model Mix → Prompt Caching → Batch Pricing → Meterline) and zero double-counting, 6-provider / 17-model catalog (`src/lib/pricing.ts`), 14 passing Vitest tests, GitHub Actions CI, Supabase schema (`reports`, `leads`, `rate_limits`, `llm_daily_spend`, and atomic `reserve_llm_budget` RPC), Groq plain-English intake (`POST /api/intake`), Resend lead capture (`POST /api/leads`), public `/r/[slug]` share pages with dynamic `next/og` cards, and engineering docs (`ARCHITECTURE.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `TESTS.md`). Completed three UI polish passes (architectural dot-grid hero, 1-click preset cards, tactile sliders, segmented quality selector, and asymmetric Bento results dashboard).
**Learned:** Tailwind CSS v4 silently renders raw unstyled HTML without `@tailwindcss/postcss` and `postcss.config.mjs`; `@supabase/supabase-js` appends `/rest/v1/` automatically (putting it in `NEXT_PUBLIC_SUPABASE_URL` breaks RPC calls with `PGRST125`); and reasoning models like `openai/gpt-oss-20b` on Groq require extra `max_tokens` headroom (`1600` instead of `900`) so reasoning tokens do not truncate the JSON response.
**Stuck on:** `POST /api/intake` initially showed the `"Daily AI intake budget reached ($2/day safety cap)"` banner at `$0` spent because `budgetErr || !budgetOk` conflated database/network failures with cap exhaustion. Splitting those error branches, running `schema.sql` with `NOTIFY pgrst, 'reload schema'`, stripping `/rest/v1/` from the Supabase URL, and bumping Groq `max_tokens` to `1600` fixed the pipeline end to end.
**Tomorrow:** Deploy to Vercel, configure production environment variables, write the entrepreneurial docs, audit the repository against the brief, and start user conversations.

## Day 5
2026-12-21
**Hours worked:** 5
**Shipped today:** Deployed TokenTrim live to Vercel (`https://tokentrim-indol-omega.vercel.app`), resolved a Vercel Secret-vs-Config conflict on `NEXT_PUBLIC_APP_URL` by recreating it as a Config variable and redeploying, and verified production flows. Authored and revised `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, `README.md`, `BUILD_LOG.md`, `RETRO.md`, and `CUSTOMER_CONVERSATIONS.md` to align with every rubric requirement.
**Learned:** Vercel refuses to save `NEXT_PUBLIC_*` environment variables as Secrets and does not let you convert an existing Secret into a Config variable in place—you have to delete, recreate it as Config, and redeploy so Next.js inlines the production URL at build time.
**Stuck on:** Compressing the build into Days 4–5 reduced git-day spread and squeezed user outreach into the final stretch of the window.
**Tomorrow:** Complete remaining real user conversations, ship at least one feedback-driven improvement, verify Mobile Lighthouse (≥85/90/90), capture live screenshots, and record the demo video.

## Day 6
2026-12-22
**Hours worked:** 0
**Shipped today:** Pending final submission tasks (complete any remaining customer interviews, Mobile Lighthouse audit on `https://tokentrim-indol-omega.vercel.app`, live screenshots, and 2–3 minute demo video in `README.md`).
**Learned:** Pending final wrap-up.
**Stuck on:** Pending final wrap-up.
**Tomorrow:** Final submission complete.
