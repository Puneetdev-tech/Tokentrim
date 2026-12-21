# Retrospective

## 1. The hardest bug you hit, and how you found it

The hardest bug was a cascading failure on `POST /api/intake` that surfaced right before deployment. When I clicked **Auto-fill form with AI** locally, the UI immediately displayed `"Daily AI intake budget reached ($2/day safety cap)"` even though not a single Groq request had succeeded.

My first suspicion was that `supabase/schema.sql` had not been applied or that `reserve_llm_budget` was missing. Inspecting `src/app/api/intake/route.ts` revealed a masking bug: `if (budgetErr || !budgetOk)` treated any Supabase or network failure identically to hitting the `$2/day` spend cap. I separated those branches so `budgetErr` logged the exact error server-side and returned HTTP `503` with a truthful fallback banner instead of blaming the budget cap. I then executed `supabase/schema.sql` with `NOTIFY pgrst, 'reload schema';` in Supabase SQL Editor—yet the UI still hit the fallback path.

To isolate the real root causes, I bypassed the browser and ran `curl` directly against `POST http://localhost:3000/api/intake` while tailing the Next.js server logs. That surfaced three stacked issues: first, the dev server had been started inside a network-restricted sandbox (`TypeError: fetch failed`); second, `NEXT_PUBLIC_SUPABASE_URL` in `.env.local` ended with `/rest/v1/`, causing Supabase to reject RPC calls with `PGRST125` because `@supabase/supabase-js` appends `/rest/v1/` automatically; and third, once Supabase succeeded, `llama-3.3-70b-versatile` returned `404 model_not_found` on my Groq account while `openai/gpt-oss-20b` truncated its JSON at `max_tokens: 900` because reasoning tokens consumed the budget. Restarting with network access, stripping `/rest/v1/`, and bumping `max_tokens` to `1600` produced a clean `200 OK` with validated multi-line JSON.

## 2. A decision you reversed during the week, and what changed your mind

Midway through the build, I reversed my initial decision to ship a bare, minimal utility form. My first working version on `localhost:3000` functioned correctly—all six providers, deterministic math, and `localStorage` persistence worked—but reviewing a screenshot of it changed my mind immediately. It looked like a plain internal admin form: a flat white background, an empty textarea expecting cold visitors to write a workload paragraph from scratch, native browser `<select>` arrows and number spinners, and a narrow `Quality Requirement` toggle leaving dead space across half the card.

Re-reading the brief made the problem clear: Meterline needs a tool it could launch on Product Hunt next month, and the results page must be credible and visually sharp enough for engineers to screenshot and drop into Slack. Cold visitors arriving from Hacker News or X rarely type 30 words into an empty box just to test whether a calculator is worth trusting.

I reversed course and ran two focused design passes using pure Tailwind CSS v4 and inline SVGs—adding zero charting or UI icon libraries so mobile Lighthouse performance would not regress. I added a subtle architectural dot-grid hero background, replaced empty-state friction with three 1-click preset mini-cards (`Support Bot + Tagger`, `Claude Opus RAG`, `Gemini Code Agent`), upgraded `Cached prefix %` and `Batchable %` into tactile sliders with live per-line `$X/mo` badges, expanded `Quality Requirement` into a balanced full-width 3-segment bar, and built an asymmetric dark/light Bento KPI layout for the results dashboard.

## 3. How your intake prompt evolved

My earliest intake prompt was too permissive: it asked the LLM to output JSON matching our TypeScript fields, listed provider names loosely, and capped generation at `max_tokens: 900`. Testing it with the multi-line input `"Support bot (40k chats/mo, GPT-4-class, long system prompt) + nightly 200k ticket tagger"` immediately exposed two failure modes.

First, shorthand phrases like `"GPT-4-class"` caused early responses to emit invalid `modelId` values (`"gpt-4"` or `"gpt-4o"`) that did not exist in our 17-model catalog, or to omit `inferredFields` when estimating token counts and caching percentages. Second, on Groq's `openai/gpt-oss-20b`, multi-workload descriptions triggered longer internal reasoning before the JSON object began; at `max_tokens: 900`, the output cut off mid-object, failing `JSON.parse()` and forcing the manual fallback.

To fix both issues systematically, I tightened the system prompt in `src/app/api/intake/route.ts` (and documented it in `PROMPTS.md`) in three ways:
1. Embedded the exact allowed `(provider, modelId)` catalog pairs and explicitly instructed the model to map legacy shorthands like `"GPT-4-class"` to a valid catalog flagship (`openai:gpt-6.3-astra`).
2. Required every estimated parameter (`avgInputTokens`, `avgOutputTokens`, `cachedPrefixShare`, `batchableShare`) to be listed in `inferredFields` so the UI highlights them with amber `inferred` badges for human review.
3. Enforced `response_format: { type: "json_object" }`, increased `max_tokens` to `1600`, and validated every returned line through Zod plus a strict catalog lookup before updating form state. Re-running the same prompt then extracted both `SupportBot` (`$640/mo`, 80% cached) and `TicketTagger` (`$360/mo`, 90% batchable) cleanly.

## 4. How you used AI coding tools

I used two AI tools with strict boundaries: **Antigravity** (an agentic coding IDE) to scaffold Next.js 15 routes, iterate on Tailwind v4 components, and run `tsc`, `lint`, and `vitest` checks; and **Gemini** as an architectural sounding board, prompt reviewer, and rubric auditor.

What I deliberately did not trust AI tools with was core cost-engine logic, security boundaries, and live production verification. I kept all pricing math 100% deterministic in `src/lib/cost-engine.ts`, verified the sequential lever ordering by hand to guarantee zero double-counting, checked that `reports` and `leads` remained strictly separated so public `/r/[slug]` pages and OG images never touch PII, and manually tested every deployed user flow in an incognito browser.

AI coding tools were wrong multiple times, and two errors stood out. First, Antigravity installed Tailwind CSS v4 (`tailwindcss@4.3.5`) without installing `@tailwindcss/postcss` or creating `postcss.config.mjs`, which left the entire app rendering as unstyled raw HTML until I diagnosed the missing PostCSS plugin. Second, the AI-generated error handler in `src/app/api/intake/route.ts` wrote `if (budgetErr || !budgetOk)` and returned `"Daily AI intake budget reached ($2/day safety cap)"` for *any* Supabase error. Catching that during live testing prevented a misleading production outage message where database errors would have masqueraded as exhausted spend limits.

## 5. Self-rating (1 to 10)

Looking honestly at both the final deployed product and how I managed the six-day timeline, here is my self-assessment across all five dimensions:

- **Discipline — 5/10:** Waiting until Day 4 to write code compressed the build into a late sprint and cost me the steady multi-day commit cadence the assignment explicitly evaluates.
- **Code quality — 8/10:** The TypeScript codebase is cleanly typed, keeps deterministic math isolated from AI intake and PII isolated from public routes, and passes lint, type-check, and 14 Vitest tests in CI.
- **Design sense — 9/10:** Pushing past the initial bare form resulted in a cohesive, Product Hunt–ready interface with tactile sliders, 1-click presets, live spend badges, and an asymmetric Bento dashboard built without heavy UI libraries.
- **Problem-solving — 8/10:** Untangling the stacked `/api/intake` failure across sandbox networking, Supabase `/rest/v1/` path duplication, and Groq reasoning-token truncation required disciplined log isolation rather than guesswork.
- **Product thinking — 8/10:** Zero-login calculation, transparent amber `inferred` badges, honest `"already efficient"` messaging below `$50/mo`, and PII-free `/r/[slug]` Open Graph cards align directly with how engineers actually evaluate and share dev tools.

Overall, the engineering and UI execution reflect what I can ship at my best, while the compressed calendar spread is the clearest operational gap I would fix next time by committing the core engine on Day 1.
