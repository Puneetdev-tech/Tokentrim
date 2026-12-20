# Metrics & Instrumentation Plan

## North Star Metric

**Weekly Qualified High-Savings Leads (`high_savings_lead = true`, potential savings ≥ $1,000/month)**

Daily Active Users (DAU) is the wrong metric for a cost calculator: an engineering team audits its LLM stack once a quarter, not every morning. Weekly Qualified High-Savings Leads captures both sides of the business—proving real teams with meaningful spend trust the math enough to hand over their email and creating direct sales pipeline for Meterline.

## 3 Input Metrics That Drive the North Star

1. **Visitor → Completed Calculation Rate (Target: ≥ 40%):** Measures whether the hero copy, 1-click example cards, and Groq plain-English intake remove enough friction for cold visitors to finish an audit.
2. **Calculator → Email Capture Rate (Target: ≥ 15%):** Measures whether the results dashboard (Bento KPIs, lever breakdown, top-3 model table) is credible and actionable enough to save or forward internally.
3. **Public Share Rate (`/r/<slug>` links created per 100 calculations, Target: ≥ 12%):** Measures organic word-of-mouth inside engineering Slack channels and on X, bringing in new high-spend visitors at $0 CAC.

## What I Would Instrument First

Before adding any third-party analytics SDK, I would instrument **4 server-side / lightweight events** tied to existing endpoints and Supabase tables:
1. `calculation_completed` (with `line_count`, `current_monthly_usd`, `used_ai_intake`, `high_savings_lead`)
2. `ai_intake_called` (latency, success vs. Zod fallback vs. `$2/day` cap hit)
3. `report_shared` (`POST /api/reports` insert + `/r/[slug]` referrer views)
4. `lead_captured` (`POST /api/leads` joined with `reports` to track MQL share and Resend delivery)

## What Number Would Make Me Change Direction

- **Visitor → Calculation rate < 20% after 500 visitors:** The input form still feels like homework. **Pivot:** Pre-render a live, interactive default savings breakdown immediately on page load so users tweak sliders instead of filling a form.
- **High-savings Lead → Booked Meterline Call < 5% after 40 MQLs:** Buyers trust the self-serve math but distrust the 20% committed-capacity claim. **Pivot:** Replace the generic call CTA with an interactive Meterline SLA/margin breakdown and instant self-serve API key trial.
