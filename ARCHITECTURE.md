# Architecture

TokenTrim is a Next.js 15 App Router application backed by Supabase (PostgreSQL) and Resend, with a deterministic TypeScript cost engine and a single rate-limited LLM intake endpoint.

## 1. System Diagram

```mermaid
flowchart LR
  User["Browser (WorkloadForm / ResultsDashboard)"]
  Intake["POST /api/intake (Node.js runtime)"]
  Groq["Groq openai/gpt-oss-20b (JSON mode, 12s timeout)"]
  Engine["src/lib/cost-engine.ts (deterministic TS)"]
  Reports["POST /api/reports (recomputes server-side)"]
  Leads["POST /api/leads (rate-limited)"]
  DB[("Supabase PostgreSQL: reports, leads, rate_limits, llm_daily_spend")]
  Resend["Resend Email API"]
  Public["GET /r/[slug] & opengraph-image (force-dynamic)"]

  User -->|"Optional plain-English text"| Intake
  Intake -->|"1. Atomic RPC consume_rate_limit (10/hr/IP)"| DB
  Intake -->|"2. Atomic RPC reserve_llm_budget ($2/day)"| DB
  Intake -->|"3. Extract structured lines"| Groq
  Groq -->|"JSON"| Intake
  Intake -->|"Zod + MODEL_BY_ID check (or fallbackToManual)"| User

  User -->|"Calculate locally"| Engine
  User -->|"Copy share link ({ workload })"| Reports
  Reports -->|"Recompute deterministically"| Engine
  Reports -->|"Insert non-PII snapshot"| DB

  User -->|"Email report / book call"| Leads
  Leads -->|"Atomic RPC consume_rate_limit (5/hr/IP) & insert PII"| DB
  Leads -->|"Send report link"| Resend

  Public -->|"SELECT non-PII reports cols"| DB
```

## 2. Data Flow: Plain-English Input to Shareable Report

1. **Input (`/`):** A visitor enters a workload manually in `WorkloadForm` or optionally types a plain-English description (≤ 1,200 chars).
2. **Optional AI Extraction (`POST /api/intake`):**
   - Hashes the caller's IP (`sha256`, truncated to 24 hex chars) and enforces a 10 req/hour bucket atomically via the Postgres RPC `consume_rate_limit` (failing closed with `503` on RPC error and `429` when exhausted).
   - Calls the atomic PostgreSQL RPC `reserve_llm_budget(0.005, 2.00)` against `llm_daily_spend` before calling Groq (using `SELECT ... FOR UPDATE` row locking).
   - Calls Groq's OpenAI-compatible endpoint (`https://api.groq.com/openai/v1/chat/completions`) with model `openai/gpt-oss-20b`, `response_format: { type: "json_object" }`, `max_tokens: 1600`, and a 12-second `AbortController` timeout.
   - Validates the output with `IntakeResponseSchema` (Zod) **and** verifies every `line.modelId` exists in `MODEL_BY_ID` with a matching `line.provider`.
   - On any error, cap hit, timeout, or invalid output, returns `fallbackToManual: true` so the user continues seamlessly in the manual form.
3. **Deterministic Cost Engine (`src/lib/cost-engine.ts`):**
   - Runs purely in TypeScript with zero LLM calls and applies levers strictly in order (no double-counting):
     1. **Model mix:** Picks the cheaper of a full downgrade or 50/50 routing—never both. Both primary and routed models must satisfy `taskScores[taskType] >= minScore`. `must_stay_frontier` keeps the current model and reports 30% easy-request routing (tier-2+ small model only) in `optionalFrontierRoutingSavings`.
     2. **Prompt caching:** Applies the chosen model's cache read/write rates (95% hit / 5% write) to the repeated input prefix.
     3. **Batch pricing:** Applies the chosen model's async/off-peak discount strictly to post-cache residual spend.
     4. **Meterline committed capacity:** Flat 20% off remaining spend, displayed separately from self-serve headline savings.
4. **Report Persistence (`POST /api/reports`):** Accepts `{ workload }` only (never trusts client-submitted totals), validates every `modelId`/`provider` pair against `MODEL_BY_ID`, recomputes `calculateCostReport(workload)` server-side, generates a 10-hex-character `slug`, and inserts a **non-PII** snapshot into `reports`.
5. **Lead Capture (`POST /api/leads`):** Enforces a 5 req/hour per-IP rate limit atomically via `consume_rate_limit`, writes email/company/role/spend band to the private `leads` table, and sends the permanent `/r/[slug]` link via Resend when `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are configured.
6. **Public Shareable View (`/r/[slug]` & `/r/[slug]/opengraph-image`):** Dynamic Node.js routes (`dynamic = "force-dynamic"`) that query **only** non-PII columns from `reports` and generate a 1200×630 Open Graph preview image.

## 3. Stack Justification

- **Next.js 15 App Router (React 19, TypeScript):** Single deployable unit for Server Component pages, dynamic OG image generation (`next/og`), and Node.js API routes. Keeps `/` fast while isolating secrets to server-only routes.
- **Tailwind CSS v4:** Lightweight styling and pure-CSS lever bars—no charting library bundle weight.
- **Zod:** Shared runtime validation between `POST /api/intake`, `POST /api/reports`, and unit tests.
- **Supabase (PostgreSQL):** Provides durable JSONB report snapshots, private `leads` storage, atomic per-IP `consume_rate_limit` RPC, and row-locked atomic budget reservation (`SELECT ... FOR UPDATE` in `reserve_llm_budget`).
- **Lazy Server Clients (`src/lib/server-clients.ts`):** `getSupabaseAdmin()` and `getResendClient()` initialize inside handlers rather than at module top level so `next build` and CI succeed with zero runtime secrets.
- **Resend:** Minimal transactional email SDK for sending saved report links with zero SMTP infrastructure.
- **Vitest + GitHub Actions:** Sub-second unit tests covering cost-engine math, quality enforcement, lever non-double-counting, and bad LLM outputs on every push to `main`.

## 4. How LLM Cost and Latency Are Bounded

- **Single LLM call site:** The LLM is only invoked in `POST /api/intake`; calculation, recommendations, and report saving use zero tokens.
- **Cheap model + strict caps:** Uses Groq `openai/gpt-oss-20b` (`$0.17/1M` input, `$0.36/1M` output) with `MAX_INPUT_CHARS = 1200` and `max_tokens: 1600`.
- **Atomic per-IP rate limiting:** `MAX_REQUESTS_PER_HOUR = 10` on `/api/intake` and `5` on `/api/leads` via Postgres RPC `consume_rate_limit` (`INSERT ... ON CONFLICT DO UPDATE ... WHERE request_count < p_max_requests`), preventing concurrent check-then-upsert bypasses. Fails closed (`503`) on DB error.
- **Hard daily spend cap:** Before calling Groq, `reserve_llm_budget` atomically reserves worst-case cost (`$0.005`/request — over 5× actual max cost of `~$0.0009`/req) against a `$2.00/day` ledger cap (`llm_daily_spend`), strictly below a `$5/day` ceiling, returning `503` with `fallbackToManual: true` when exhausted or on RPC error.
- **Bounded latency:** 12-second `AbortController` timeout on the Groq `fetch`; on abort or error, the client falls back immediately to the manual form.
- **Zero-trust output parsing:** Strict JSON mode + Zod schema + `MODEL_BY_ID` provider/model match guarantees malformed or hallucinated responses never reach the cost engine.

## 5. What Changes at 10,000 Reports/Day

At 10,000 reports/day (~0.12 req/s average, ~1–5 req/s burst), the architecture stays intact, with these targeted upgrades:

1. **Move rate limiting & budget checks off Postgres:** Replace `consume_rate_limit` and `reserve_llm_budget` RPCs with Redis/Upstash atomic counters (`INCR` + TTL) to avoid hot-row contention and reduce API tail latency.
2. **Cache public reports and OG images:** Add CDN/ISR caching (`Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`) on `/r/[slug]` and `/r/[slug]/opengraph-image` since saved reports are immutable snapshots.
3. **Database indexing & retention:** Ensure indexes on `reports(slug)` (already unique) and `reports(created_at)`, add a TTL/archival job for old unlinked reports, and partition or periodically purge expired `rate_limits` rows.
4. **Queue email delivery:** Offload Resend calls from `POST /api/leads` to a background queue (e.g., QStash / SQS / Supabase webhook) with retries and dead-letter handling so lead submissions return immediately and survive transient email outages.
5. **Intake spend & abuse controls:** Raise the daily cap intentionally, add bot protection (e.g., Cloudflare Turnstile) on `/api/intake` and `/api/leads`, and track actual token usage from Groq responses instead of only worst-case reservations.
6. **Observability & pricing freshness:** Add structured logging and alerting (error rate, p95 latency, intake fallback rate), and automate scheduled checks/updates of `src/lib/pricing.ts` against provider pricing pages.
