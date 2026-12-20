# Go-To-Market Strategy

## Target User

**VP of Engineering, Head of AI, or Technical Co-Founder at a Seed to Series B B2B SaaS company (15–120 employees)** spending **$3,000–$40,000/month** across OpenAI, Anthropic, or Google APIs. They own gross margin and infrastructure spend, are technical enough to distrust gated "ROI calculators," and lack two free days to audit caching, batching, and cross-provider pricing manually.

## The Trigger Moment & Search Intent

The monthly cloud and API invoice lands on the 1st of the month—or a board deck review flags gross margin slipping below 70% because an LLM feature scaled faster than expected. That evening, the engineering lead searches:
- *"reduce OpenAI API bill without losing quality"*
- *"Anthropic prompt caching vs batch pricing calculator"*
- *"cheaper alternative to Claude Opus / GPT-5 for classification"*

## Where They Spend Time Online

- **Communities:** Hacker News (`news.ycombinator.com`), `r/LLMDevs`, `r/SaaS`, and `r/LocalLLaMA`.
- **Newsletters:** *The Pragmatic Engineer*, *Latent Space*, *TLDR AI*, and *ByteByteGo*.
- **Discord & Slack:** Latent Space Discord, LangChain Discord, Vercel Community Discord, and private CTO/founder Slack groups (Rands Leadership Slack, YC Bookface).
- **X (Twitter):** AI engineering and FinOps lists following practitioners who share real token-cost teardowns and model benchmarks.

## Getting the First 100 Users in 30 Days ($0 Paid Budget)

1. **Days 1–7 — Show HN & Technical Teardown (Target: 40 users):** Launch *"Show HN: TokenTrim – Deterministic LLM cost optimizer with zero double-counting."* Link directly to `src/lib/cost-engine.ts` and `PRICING_SOURCES.md` so engineers see the math is auditable, not marketing fluff.
2. **Days 8–14 — X Teardown Thread + Community Posts (Target: 25 users):** Publish 3 anonymized workload audits using live `/r/<slug>` Open Graph preview cards (Support Bot + Tagger, Claude Opus RAG, Gemini Code Agent) on X, `r/LLMDevs`, and Latent Space Discord. Invite teams to reply with their stack for a custom link.
3. **Days 15–30 — Pre-Built Outbound Audits (Target: 35 users):** Identify 60 recently funded Seed/Series A AI startups from YC launches and Product Hunt. Estimate their likely pipeline in TokenTrim, generate a clean `/r/<slug>` URL, and send a 3-sentence cold email to the CTO with the pre-filled breakdown.

## One Distribution Channel Only Meterline Could Use

**Monthly "Anonymous Fleet Benchmark" Reports from Meterline's Routing Gateway:** Because Meterline already routes live production traffic across providers, Meterline can publish anonymized quarterly benchmarks (e.g., *"Median Series A support bot overpays 62% by skipping prompt caching"*) and embed a **"Compare your stack against this benchmark"** button that deep-links directly into TokenTrim. No standalone calculator or agency has live multi-tenant routing telemetry to back its numbers.

## What Good Week-1 Numbers Look Like

- **Unique visitors:** 600–1,000 (driven primarily by Show HN + X)
- **Completed calculations:** 250+ (≥ 35% visitor-to-calculation rate)
- **Public `/r/<slug>` links shared:** 30+ (≥ 12% share rate)
- **Emails captured (`leads`):** 35+ (≥ 14% of calculators)
- **High-savings MQLs (`≥ $1,000/mo`):** 8–12 qualified teams
- **Meterline calls booked:** 2–3 in Week 1
