# Go-To-Market Strategy

## Positioning

TokenTrim is a free, zero-login LLM cost-optimization calculator built as a bottom-up lead engine for **Meterline**. Instead of gating a generic ROI spreadsheet behind a sales form, TokenTrim gives engineering teams an immediate, deterministic, zero-double-counting savings breakdown across 6 providers and 18 models—earning technical trust before pitching Meterline's 20% committed-capacity savings.

## Ideal Customer Profile (ICP)

- **Primary buyer:** CTOs, VP Engineering, Staff AI/Platform Engineers, and technical founders at Seed to Series B AI-native SaaS companies.
- **Spend profile:** $2,000–$50,000/month across OpenAI, Anthropic, Google, Mistral, DeepSeek, or Groq.
- **Pain point:** LLM API bills have quietly become a top-3 COGS line item, but engineers lack time to model prompt-caching hit rates, async batch windows, and cross-provider downgrades without overestimating savings.
- **Disqualifier:** Hobbyists spending <$100/month (still served honestly via the "already efficient" state to build goodwill, but not routed to sales).

## Core Growth Loop (Product-Led Virality)

1. An engineer runs their workload (via 1-click preset, plain-English Groq intake, or manual sliders) and discovers $15k–$80k/year in realistic savings.
2. They click **Copy public share link** to drop `/r/<slug>` into their company's `#engineering` or `#finance` Slack channel.
3. The dynamic `next/og` preview card displays the exact monthly/annual savings directly in Slack, Linear, or X—without leaking any email or company PII—pulling teammates and peers back to run their own workloads.

## 4-Week Launch Playbook

### Week 1: Technical Credibility Launch
- **Show HN ("Show HN: TokenTrim – Deterministic LLM cost optimizer with zero double-counting"):** Lead with the engineering angle—why naive calculators stack 60% downgrade + 50% caching + 50% batching into impossible >100% savings, and link directly to `src/lib/cost-engine.ts` and `PRICING_SOURCES.md`.
- **X / Twitter thread:** Post 3 real anonymized workload audits (Support Bot + Tagger, Claude Opus RAG, Gemini Code Agent) using live `/r/<slug>` cards and invite founders to reply with their stack for a public teardown.
- **Developer communities:** Share in `r/LLMDevs`, `r/LocalLLaMA`, `r/SaaS`, and AI engineering Discords (Latent Space, LangChain, Vercel) framed around the Dec 2026 6-provider pricing comparison rather than a sales pitch.

### Week 2: Product Hunt & Founder Outbound
- **Product Hunt launch:** Highlight zero-login instant calculation, 1-click example cards, and verifiable official provider rates.
- **Targeted outbound (50 accounts/week):** Monitor YC launches, Hacker News "Launch HN" posts, and GitHub AI repos; pre-build a custom `/r/<slug>` estimate for their likely workload and send a 3-sentence cold email ("Ran a rough estimate on your RAG pipeline—looks like prompt caching + batching saves ~$1,800/mo before touching quality").

### Weeks 3–4: SEO & Price-Change Triggers
- **Programmatic comparison pages (next iteration):** `/compare/claude-opus-vs-gemini-pro`, `/compare/prompt-caching-calculator`, targeting high-intent queries whenever OpenAI, Anthropic, or Google drops list prices.
- **Pricing-update alerts:** Re-engage email leads automatically whenever a provider cuts token rates by >15%, linking them to an updated report.

## Conversion Path to Meterline

| Savings Tier | On-Page Experience | Meterline Action |
| :--- | :--- | :--- |
| **< $50/mo** | Honest *"You're already running lean"* banner; zero invented savings. | Build brand trust; no sales pitch. |
| **$50–$999/mo** | Full self-serve waterfall + email copy of report. | Nurture list; alert when spend grows or prices shift. |
| **≥ $1,000/mo** | High-contrast dark-slate **Meterline Committed Capacity** callout showing additional flat 20% off post-optimization spend + **"Book a savings call"** CTA. | Route lead from Supabase `leads` table to Meterline founder/AE within 2 hours with their exact `/r/<slug>` breakdown attached. |

## Kill Criteria & Pivot Signals (Day 30)

- **Visitor → Calculation rate < 25%:** Form still has too much friction; default directly into a pre-calculated interactive result on page load.
- **Calculation → Email capture < 8%:** Report value is too easy to screenshot without saving; add downloadable CFO-ready PDF/CSV export gated behind email.
- **High-savings lead → Booked call < 10%:** Buyers distrust the 20% Meterline committed-capacity claim; add a transparent breakdown of how Meterline pools/negotiates enterprise commitments.
