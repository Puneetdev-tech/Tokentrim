# Unit Economics

## Value of a Converted Customer to Meterline

Assume a typical Series A customer converted through TokenTrim spends **$12,000/month ($144,000/year)** on LLM APIs after self-serve optimizations. Meterline's committed-capacity pools and routing gateway deliver a flat **20% discount ($28,800/year gross savings)**.

- **Meterline pricing model:** 25% share of realized savings (equivalent to a 5% fee on managed spend) = **$7,200/year ACV ($600/month)**.
- **Gross margin:** **80%** (routing gateway compute, observability, and support cost ~$120/month per account).
- **Average customer lifetime:** **24 months** (high switching cost once routing and committed capacity are integrated).
- **Customer LTV (gross-margin adjusted):** `$7,200 × 2 years × 0.80` = **$11,520 LTV**.

## Customer Acquisition Cost (CAC) by GTM Channel

TokenTrim's infrastructure costs **$0/month** at MVP scale and **~$0.002/report** at 30,000 reports/month (Supabase + Vercel + Resend + Groq capped at `$2/day`). Real CAC is founder/engineer time amortized at **$100/hour**:

| GTM Channel | Monthly Effort / Cost | Expected Closed Customers / Mo | Implied CAC |
| :--- | :--- | :---: | :---: |
| **Show HN / X / Dev Communities** | 12 hrs/mo ($1,200) + $50 infra | 2.0 | **$625** |
| **Pre-Built Outbound `/r/<slug>` Audits** | 20 hrs/mo ($2,000) | 1.5 | **$1,333** |
| **Meterline Fleet Benchmark Reports** | 8 hrs/mo ($800) | 2.5 | **$320** |
| **Organic `/r/<slug>` Viral Sharing** | $20 infra | 1.0 | **$20** |
| **Blended Total** | **$4,070/mo** | **7.0 / mo** | **$581** |

At a **$581 blended CAC** vs. **$11,520 LTV**, LTV:CAC is **19.8x** with **1.2-month payback**.

## Break-Even Conversion Rates (Report → Call → Customer)

To keep CAC under **$2,000** (maintaining a healthy >5x LTV:CAC and <4-month payback) at a blended program cost of **$4,000/month** generating **2,000 completed reports/month** ($2.00 cost per report):

- **Minimum profitable end-to-end rate (Report → Paying Customer):** `2 customers / 2,000 reports` = **0.10%**.
- **Required funnel step rates to clear 0.10%:**
  - Report → Email captured: **10%** (200 leads)
  - Email → High-savings MQL (`≥ $1,000/mo`): **15%** (30 MQLs)
  - MQL → Call booked: **20%** (6 SQLs)
  - Call booked → Paying customer: **33%** (**2.0 customers/month** → **$2,000 CAC**)

If actual performance hits our target funnel (15% email × 20% MQL × 15% call × 25% close = **0.1125%**), TokenTrim is profitable from Month 2 onward.

## Path to $1M ARR in 18 Months

At **$7,200 ACV**, reaching **$1,000,000 ARR** requires **139 active paying customers** (or ~155 gross adds assuming 10% annual churn) over 18 months—an average of **8.6 new customers/month** (ramping from 2/month in Month 1 to 15/month by Month 18).

For TokenTrim to drive this alone, four things must be true:
1. **Traffic scale:** Reach **12,000–15,000 completed reports/month** by Month 12 via programmatic provider-comparison SEO pages, price-drop alerts, and Meterline benchmark embeds.
2. **Steady high-spend mix:** At least **20% of email leads** must spend ≥ $5,000/month (otherwise ACV drops below $3,000 and customer count doubles).
3. **Fast sales follow-up:** Meterline AEs must contact `high_savings_lead` signups within 2 hours with their `/r/<slug>` breakdown to sustain a ≥ 15% MQL-to-call rate.
4. **Mid-market expansion:** Average account spend expands 25%+ in Year 2 as customers add more AI features, pushing effective ACV from $7.2k toward $9k+.
