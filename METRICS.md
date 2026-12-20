# Metrics & Instrumentation Plan

## North Star Metric

**Weekly Qualified High-Savings Leads (`high_savings_lead = true`, savings ≥ $1,000/month)** — measures both product utility (real teams with meaningful spend completing an audit) and direct pipeline value for Meterline.

## Full Funnel Metrics & Targets

| Stage | Metric | Target (Month 1) | Data Source |
| :--- | :--- | :---: | :--- |
| **Acquisition** | Unique visitors / week | 2,500 | Vercel Web Analytics |
| **Activation** | Visitor → Calculation completed | ≥ 40% | Client event / `POST /api/reports` |
| **AI Intake Adoption** | % of calculations using Plain-English AI Intake | 35–50% | `llm_daily_spend` & API logs |
| **Lead Capture** | Calculators → Email submitted | ≥ 15% | Supabase `leads` table |
| **Qualification** | Leads with `savings >= $1,000/mo` | ≥ 20% | Joined `leads` + `reports` |
| **Virality (K-factor)** | Share links copied per 100 calculations | ≥ 12% | `POST /api/reports` + `/r/[slug]` views |
| **Pipeline Conversion** | High-savings leads → Booked Meterline call | ≥ 15% | Calendar / CRM tracking |

## Guardrail Metrics (Never Regress)

- **Mobile Lighthouse:** Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90.
- **AI Intake Reliability:** p95 latency < 4.0s; Zod/catalog fallback rate < 5%.
- **Daily LLM Spend:** Strictly ≤ $2.00/day (`llm_daily_spend.reserved_usd`).
- **Privacy Integrity:** Zero PII fields ever returned by `/r/[slug]` or `/r/[slug]/opengraph-image`.

## Ready-to-Run Supabase SQL Queries

### 1. Daily Reports & High-Savings Share
```sql
select
  date_trunc('day', created_at) as day,
  count(*) as total_reports,
  count(*) filter (where (report_json->>'highSavingsLead')::boolean = true) as high_savings_reports,
  round(avg((report_json->'totals'->>'totalSelfServeSavings')::numeric), 2) as avg_monthly_savings_usd
from reports
group by 1
order by 1 desc;
```

### 2. Lead Capture Conversion & Meterline Pipeline Queue
```sql
select
  l.created_at,
  l.email,
  l.company,
  r.slug,
  (r.report_json->'totals'->>'currentMonthly')::numeric as current_monthly_usd,
  (r.report_json->'totals'->>'totalSelfServeSavings')::numeric as self_serve_savings_usd,
  (r.report_json->'totals'->>'meterlineAdditionalSavings')::numeric as meterline_savings_usd
from leads l
left join reports r on r.id = l.report_id
where (r.report_json->>'highSavingsLead')::boolean = true
order by l.created_at desc;
```

### 3. Daily AI Intake Budget Utilization
```sql
select
  spend_date,
  reserved_usd,
  round((reserved_usd / 2.00) * 100, 1) as pct_of_daily_cap
from llm_daily_spend
order by spend_date desc
limit 14;
```
