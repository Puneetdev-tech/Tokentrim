# TokenTrim — Deterministic LLM Cost Optimizer

**Live App:** https://tokentrim-indol-omega.vercel.app  
**Repository:** https://github.com/Puneetdev-tech/Tokentrim  
**Demo Video (2–3 min walkthrough):** https://youtu.be/-xUXqsM0D-8

TokenTrim is a free, zero-login LLM cost-optimization calculator built for engineering leads and technical founders who want to cut API spend without guessing. It models downgrades, smart routing, prompt caching, and batch pricing across **6 providers and 17 models** using deterministic TypeScript math with zero double-counting, while serving as a high-trust lead-generation asset for Meterline. DeepSeek's official API only publishes 2 active models (`deepseek-v4-pro` and `deepseek-flash`), so no 3rd model was fabricated.

---

## Screenshots

### Hero & Plain-English AI Intake
![Hero and Plain-English AI Intake](./docs/screenshots/hero-intake.png)

### Workload Builder with Inferred Badges & Tactile Sliders
![Workload Builder](./docs/screenshots/workload-builder.png)

### Results Dashboard (Bento KPIs, Lever Breakdown & Top-3 Table)
![Results Dashboard](./docs/screenshots/result-dashboard.png)

### Mobile PageSpeed Insights (100 / 96 / 100 / 100)
![Mobile PageSpeed Insights](./docs/screenshots/lighthouse-mobile.png)

---

## Quick Start

### 1. Clone & install
```bash
git clone [https://github.com/Puneetdev-tech/Tokentrim.git](https://github.com/Puneetdev-tech/Tokentrim.git)
cd Tokentrim
npm install
```

### 2. Environment variables
Copy `.env.example` to `.env.local` and populate all 6 variables:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-id>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
GROQ_API_KEY=gsk_...
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=TokenTrim <onboarding@resend.dev>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> `NEXT_PUBLIC_SUPABASE_URL` must be the bare project URL without `/rest/v1/`.

### 3. Initialize Supabase & run locally
1. Paste `supabase/schema.sql` into your Supabase **SQL Editor** and click **Run** (creates `reports`, `leads`, `rate_limits`, `llm_daily_spend`, and the atomic `reserve_llm_budget` RPC).
2. Start the dev server and run checks:
```bash
npm run dev
npx tsc --noEmit && npm run lint && npx vitest run
```

### 4. Deploy (Vercel)
1. Import `Puneetdev-tech/Tokentrim` in [vercel.com/new](https://vercel.com/new).
2. Add the 6 environment variables above (set `NEXT_PUBLIC_APP_URL` as a **Config** variable pointing to your live `https://<your-app>.vercel.app` URL).
3. Deploy (and trigger one Redeploy if `NEXT_PUBLIC_APP_URL` was updated after the initial build).

---

## Decisions

1. **Deterministic TypeScript cost engine instead of LLM-generated estimates:** An LLM is used *only* for optional plain-English form extraction (`POST /api/intake`). All savings math runs in pure TypeScript (`src/lib/cost-engine.ts`) so numbers are reproducible, auditable, instant on slider drags, and immune to hallucination.
2. **Sequential lever ordering (Model Mix → Caching → Batching → Meterline):** Naive calculators multiply independent discounts and claim impossible >100% savings. Applying caching only to post-model-mix input tokens and batching only to post-cache residual spend guarantees zero double-counting.
3. **Groq free tier (`openai/gpt-oss-20b`) + atomic `$2.00/day` Supabase RPC cap:** Keeps MVP operating costs at `$0` while enforcing a strict database-locked spend ceiling (`FOR UPDATE` in `reserve_llm_budget`) well below the `$5/day` safety requirement, with automatic fallback to the manual form.
4. **Pure CSS lever bars over charting libraries (Recharts / Chart.js):** Skipping heavy chart packages saves ~150–300 kB of client JS, keeping mobile Lighthouse Performance high without sacrificing visual clarity on the results dashboard.
5. **Hard table separation between `reports` and `leads`:** Public `/r/[slug]` pages and dynamic `next/og` social cards read exclusively from the non-PII `reports` table, making accidental email or company-name leaks structurally impossible.

---

## Project Documentation

| Engineering Docs | Entrepreneurial & Process Docs |
| :--- | :--- |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | [`GTM.md`](./GTM.md) |
| [`PRICING_SOURCES.md`](./PRICING_SOURCES.md) | [`UNIT_ECONOMICS.md`](./UNIT_ECONOMICS.md) |
| [`MODEL_TIERS.md`](./MODEL_TIERS.md) | [`LANDING_COPY.md`](./LANDING_COPY.md) |
| [`PROMPTS.md`](./PROMPTS.md) | [`METRICS.md`](./METRICS.md) |
| [`TESTS.md`](./TESTS.md) | [`CUSTOMER_CONVERSATIONS.md`](./CUSTOMER_CONVERSATIONS.md) |
| [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) | [`BUILD_LOG.md`](./BUILD_LOG.md) & [`RETRO.md`](./RETRO.md) |
