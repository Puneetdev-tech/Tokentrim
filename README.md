# TokenTrim — Deterministic LLM Cost Optimizer

**Live App:** https://tokentrim-indol-omega.vercel.app  
**Repository:** https://github.com/Puneetdev-tech/Tokentrim  
**Demo Video (2–3 min walkthrough):** _[Add Loom / unlisted YouTube link before final submission]_

TokenTrim helps engineering teams cut LLM API spend across **6 major providers** (OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq) and **18 current models** using deterministic math and **zero double-counting**. No login required.

---

## Screenshots

> _[Add 3+ screenshots of the live deployed app before final submission:]_
> 1. `docs/screenshots/hero-intake.png` — Hero + Plain-English AI Intake with 1-click presets
> 2. `docs/screenshots/workload-builder.png` — Tactile workload cards with `inferred` badges and sliders
> 3. `docs/screenshots/results-dashboard.png` — Bento KPI cards, lever breakdown bars, and top-3 comparison table

---

## How the Cost Engine Works (Zero Double-Counting)

Every dollar figure is computed deterministically in TypeScript (`src/lib/cost-engine.ts`) using verified official provider rates (`src/lib/pricing.ts`). Optimization levers apply sequentially so discounts never stack above reality:

1. **Model Mix (Downgrade vs. 50/50 Routing — mutually exclusive):** Evaluates eligible models meeting the user's quality tier (`must_stay_frontier`, `good_enough`, or `cheapest`) and picks the cheaper of a full downgrade *or* a 50/50 split—never both. `must_stay_frontier` workloads keep their current flagship model in the headline and surface 30% easy-request routing only as an optional note.
2. **Prompt Caching:** Applies steady-state 95% cache read / 5% cache write pricing to the *post-model-mix* input cost (not the original expensive model).
3. **Batch / Async Pricing:** Applies the provider's 50% batch discount strictly to the *post-cache* residual spend.
4. **Meterline Committed Capacity:** Applies a flat 20% discount to remaining post-optimization spend, displayed separately from self-serve savings. Workloads with `< $50/mo` potential savings display an honest "already efficient" banner instead of inventing savings.

---

## Tech Stack

- **Frontend & API:** Next.js 15 (App Router), React, TypeScript, Tailwind CSS v4 (zero charting libraries—lightweight CSS progress bars for fast mobile Lighthouse scores)
- **Database & Guardrails:** Supabase Postgres (`reports`, `leads`, `rate_limits`, `llm_daily_spend`, plus atomic `reserve_llm_budget` RPC enforcing a hard `$2.00/day` safety cap)
- **Plain-English AI Intake:** Groq OpenAI-compatible API (`openai/gpt-oss-20b`, strict JSON mode, Zod + model catalog validation, graceful manual fallback)
- **Transactional Email:** Resend (sends shareable `/r/[slug]` report links; PII stored strictly in `leads`, never exposed on public report routes or `next/og` images)
- **Testing & CI:** Vitest (`13/13` unit & intake validation tests) + GitHub Actions (`.github/workflows/ci.yml`)

---

## Local Setup

### 1. Clone & install
```bash
git clone https://github.com/Puneetdev-tech/Tokentrim.git
cd Tokentrim
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your keys:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-id>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
GROQ_API_KEY=gsk_...
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=TokenTrim <onboarding@resend.dev>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> Note: `NEXT_PUBLIC_SUPABASE_URL` must be the bare project URL (without `/rest/v1/`).

### 3. Initialize Supabase schema
Paste `supabase/schema.sql` into your Supabase **SQL Editor** and click **Run**.

### 4. Run locally & execute tests
```bash
npm run dev
npx tsc --noEmit && npm run lint && npx vitest run
```

---

## Key Engineering & Product Trade-offs

1. **Deterministic TypeScript engine over LLM-generated estimates:** Using an LLM *only* for optional plain-English structuring (`POST /api/intake`) and computing all savings in pure TypeScript guarantees reproducible math, instant slider feedback, and zero hallucinated dollar figures.
2. **Groq free tier (`openai/gpt-oss-20b`) with atomic `$2/day` Supabase cap:** Keeps MVP operating costs at `$0` while demonstrating production cost-bounding (`reserve_llm_budget` with `FOR UPDATE` row locking) and automatic fallback to the manual form.
3. **Pure CSS lever bars over charting libraries (Recharts/Chart.js):** Avoids ~150–300 kB of client JavaScript, keeping First Load JS lean for mobile Lighthouse Performance while still rendering crisp, responsive visual breakdowns.
4. **Hard table separation between `reports` and `leads`:** Public `/r/[slug]` pages and dynamic `next/og` social cards query only the non-PII `reports` table, making accidental email/company leaks structurally impossible.
5. **Static versioned pricing catalog (`src/lib/pricing.ts`) over live web scraping:** Scraping provider pricing pages at runtime is brittle and slow; a curated, date-stamped catalog (`PRICING_SOURCES.md`) ensures deterministic testability and zero external latency during calculation.

---

## Project Documentation

| Engineering Docs | Entrepreneurial & Process Docs |
| :--- | :--- |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | [`GTM.md`](./GTM.md) |
| [`PRICING_SOURCES.md`](./PRICING_SOURCES.md) | [`UNIT_ECONOMICS.md`](./UNIT_ECONOMICS.md) |
| [`MODEL_TIERS.md`](./MODEL_TIERS.md) | [`LANDING_COPY.md`](./LANDING_COPY.md) |
| [`PROMPTS.md`](./PROMPTS.md) | [`METRICS.md`](./METRICS.md) |
| [`TESTS.md`](./TESTS.md) | [`CUSTOMER_CONVERSATIONS.md`](./CUSTOMER_CONVERSATIONS.md) *(in progress)* |
| [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) | [`BUILD_LOG.md`](./BUILD_LOG.md) & [`RETRO.md`](./RETRO.md) *(in progress)* |
