# Unit Economics

## Marginal Cost per Report

TokenTrim is engineered to run at **$0/month during MVP validation** and under **$0.002 per report at scale** by keeping all cost math deterministic in TypeScript and strictly bounding the single optional LLM call (`POST /api/intake`).

| Component | Current MVP Setup | Cost per 1,000 Reports | Hard Guardrail |
| :--- | :--- | :---: | :--- |
| **Cost engine math** | Deterministic TypeScript (client + server verify) | $0.00 | Zero external API calls |
| **AI Plain-English Intake** | Groq Free Tier (`openai/gpt-oss-20b`, ~40% of users) | $0.00 (MVP) / ~$0.32 (paid tier) | Atomic `$2.00/day` Supabase RPC cap (`reserve_llm_budget`) + 10 req/hr/IP |
| **Database (Supabase)** | Free tier (500 MB DB, 5 GB egress) | $0.00 (MVP) | Non-PII JSONB rows (~2 KB/report) |
| **Hosting & OG Images (Vercel)** | Hobby free tier | $0.00 (MVP) | Lightweight CSS bars (zero chart libs; 112 kB JS) |
| **Transactional Email (Resend)** | Free tier (100/day, 3,000/mo) | $0.00 (MVP) / ~$0.15 (paid, 15% lead rate) | 5 leads/hr/IP rate limit |

## Monthly Infrastructure Cost by Scale Tier

Assumptions: 40% of visitors use AI intake, 15% submit email for a saved copy, and `/r/[slug]` reports are cached at the CDN edge at higher tiers.

| Scale Tier | Reports / Day | Monthly Reports | Infra + AI + Email Cost / Mo | Effective Cost / Report |
| :--- | :---: | :---: | :---: | :---: |
| **MVP / Launch** | 100 | 3,000 | **$0 – $5** (Free tiers) | ~$0.000 – $0.0017 |
| **Growth** | 1,000 | 30,000 | **~$70** (Vercel Pro $20 + Supabase Pro $25 + Resend Pro $20 + Groq ~$5) | ~$0.0023 |
| **Scale** | 10,000 | 300,000 | **~$320** (Vercel Pro + usage ~$80 + Supabase Pro + Upstash Redis $40 + Resend $90 + Groq $110) | ~$0.0011 |

Even if an adversary triggers the AI intake endpoint continuously, the Supabase `reserve_llm_budget` RPC caps maximum LLM exposure at **$2.00/day ($60/month)**—failing gracefully to the manual form with zero downtime.

## B2B Lead Funnel & Meterline ROI

Assuming TokenTrim reaches **10,000 monthly visitors** via organic developer channels (HN, X, SEO, shared `/r/[slug]` links):

| Funnel Stage | Conversion Rate | Monthly Volume |
| :--- | :---: | :---: |
| Landing page visitors | — | 10,000 |
| Completed cost calculations | 40% | 4,000 |
| Email captures (`leads` table) | 15% of calculators | 600 |
| High-savings MQLs (`≥ $1,000/mo` savings) | 20% of leads | 120 |
| Qualified sales calls booked (SQLs) | 15% of MQLs | 18 |
| Closed-won Meterline customers | 25% of SQLs | **4.5 / month** |

### Customer Acquisition Cost (CAC) vs. Lifetime Value (LTV)

- **Blended Monthly Program Cost (at 10k visitors/mo):** ~$70 infra + ~$1,500 amortized content/outbound/engineering maintenance = **~$1,570/mo**.
- **Cost per High-Savings MQL:** `$1,570 / 120` = **~$13.08**.
- **Cost per Booked SQL:** `$1,570 / 18` = **~$87.22**.
- **Implied CAC (per closed customer):** `$1,570 / 4.5` = **~$349**.
- **Illustrative Meterline ACV & LTV:** A mid-market customer spending **$10,000/mo** ($120k/yr) on LLM APIs saves $24k/yr via Meterline's 20% committed capacity. If Meterline retains a 25% share of realized savings (or equivalent 5% platform fee on managed spend), net revenue is **$6,000/yr ACV** (~$12,000 LTV assuming 24-month retention and 80% gross margin = **$9,600 gross-margin LTV**).
- **LTV : CAC Ratio:** `~$9,600 : $349` ≈ **27.5x**, with **CAC payback under 1 month**.

## Downside Sensitivity Check

If real-world conversion is **3x worse** than modeled (1.5 closed customers/month instead of 4.5):
- Implied CAC rises to **~$1,047**.
- LTV : CAC remains **~9.2x** with **~2.1 months** payback—well above the healthy 3x B2B SaaS threshold.
