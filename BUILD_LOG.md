# Build Log

> Note on timeline: Due to competing academic deadlines during the first four days of the window, the core build, debugging, UI polish, and deployment were compressed into an intensive sprint on Days 5–6 (`2026-12-20` to `2026-12-21`). Zero-hour days and actual commit dates are logged honestly below without backdating.

## Day 1
2026-12-16
**Hours worked:** 0
**Shipped today:** Nothing shipped. Received the Meterline assignment brief and skimmed the six MVP requirements, deterministic math constraint, and exact documentation checklist.
**Learned:** The review checks exact root filenames, word-count windows, and PII isolation just as strictly as the deployed app.
**Stuck on:** Competing college coursework and lab deadlines left no uninterrupted block to initialize the repository.
**Tomorrow:** Clear coursework backlog so I can start researching current provider rates.

## Day 2
2026-12-17
**Hours worked:** 0
**Shipped today:** Nothing shipped. Kept notes on the deterministic lever order (Model Mix → Prompt Caching → Batch Pricing → Meterline) and how to prevent double-counting.
**Learned:** Avoiding overlapping discount multiplication is the core technical differentiator over typical marketing ROI calculators.
**Stuck on:** Still tied up with academic submissions; no coding block available.
**Tomorrow:** Finish reviewing official provider pricing pages.

## Day 3
2026-12-18
**Hours worked:** 0
**Shipped today:** Nothing shipped.
**Learned:** Skimming official provider pricing pages confirmed that prompt-caching write/read ratios and async batch discounts vary significantly across providers, so a single flat multiplier would produce inaccurate estimates.
**Stuck on:** Still tied up with academic submissions; underestimated how much risk I was creating by delaying the initial repo scaffold.
**Tomorrow:** Wrap up remaining commitments and finalize the stack plan.

## Day 4
2026-12-19
**Hours worked:** 0
**Shipped today:** Nothing shipped. Outlined the stack plan on paper (Next.js 15 App Router, TypeScript, Tailwind CSS v4, Supabase Postgres, Groq free tier for optional AI intake, and Resend for report emails) so the build sprint could move cleanly.
**Learned:** Delaying until Day 5 eliminated my buffer for multi-day git spread and left customer interviews tight against the deadline.
**Stuck on:** Did not start coding early enough in the week.
**Tomorrow:** Full-day build sprint to implement the cost engine, tests, API routes, UI, and engineering docs.

## Day 5
2026-12-20
**Hours worked:** 11
**Shipped today:** Built TokenTrim end to end in Next.js 15, TypeScript, and Tailwind CSS v4: deterministic cost engine (`src/lib/cost-engine.ts`) with sequential lever math (Model Mix → Prompt Caching → Batch Pricing → Meterline) and zero double-counting, 6-provider / 17-model catalog (`src/lib/pricing.ts`), 14 passing Vitest tests, GitHub Actions CI, Supabase schema (`reports`, `leads`, `rate_limits`, `llm_daily_spend`, and atomic `reserve_llm_budget` RPC), Groq plain-English intake (`POST /api/intake`), Resend lead capture (`POST /api/leads`), public `/r/[slug]` share pages with dynamic `next/og` cards, and engineering docs (`ARCHITECTURE.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `TESTS.md`). Completed three UI polish passes (architectural dot-grid hero, 1-click preset cards, tactile sliders, segmented quality selector, and asymmetric Bento results dashboard).
**Learned:** Tailwind CSS v4 silently renders raw unstyled HTML without `@tailwindcss/postcss` and `postcss.config.mjs`; `@supabase/supabase-js` appends `/rest/v1/` automatically (putting it in `NEXT_PUBLIC_SUPABASE_URL` breaks RPC calls with `PGRST125`); and reasoning models like `openai/gpt-oss-20b` on Groq require extra `max_tokens` headroom (`1600` instead of `900`) so reasoning tokens do not truncate the JSON response.
**Stuck on:** `POST /api/intake` initially showed the `"Daily AI intake budget reached ($2/day safety cap)"` banner at `$0` spent because `budgetErr || !budgetOk` conflated database/network failures with cap exhaustion. Splitting those error branches, running `schema.sql` with `NOTIFY pgrst, 'reload schema'`, stripping `/rest/v1/` from the Supabase URL, and bumping Groq `max_tokens` to `1600` fixed the pipeline end to end.
**Tomorrow:** Deploy to Vercel, run final pricing/engineering audits, finish all docs, and wrap up submission.

## Day 6
2026-12-21
**Hours worked:** 5
**Shipped today:** Deployed TokenTrim live to Vercel (`https://tokentrim-indol-omega.vercel.app`), resolved a Vercel Secret-vs-Config conflict on `NEXT_PUBLIC_APP_URL` by recreating it as a Config variable and redeploying, completed a full pricing/model verification pass (`2026-12-21`, 17 verified active models, removed deprecated Groq Llama entries, corrected `mistral-5-nano` output rate), added quality-gated routing and the atomic `consume_rate_limit` RPC, verified all 14 Vitest tests (`6` cost-engine + `8` intake validation), authored `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, `README.md`, `BUILD_LOG.md`, `RETRO.md`, and an honest incomplete `CUSTOMER_CONVERSATIONS.md`, and finalized the Mobile Lighthouse audit, live screenshots, and demo video walkthrough.
**Learned:** Vercel refuses to save `NEXT_PUBLIC_*` environment variables as Secrets and does not let you convert an existing Secret into a Config variable in place—you have to delete, recreate it as Config, and redeploy so Next.js inlines the production URL at build time.
**Stuck on:** Compressing the build into Days 5–6 reduced git-day spread and prevented scheduling three live user interviews before the submission cutoff; documented transparently in `CUSTOMER_CONVERSATIONS.md` instead of fabricating research.
**Tomorrow:** Final submission complete.
