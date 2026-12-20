# Landing Page Copy & Conversion Rationale

## Above the Fold

- **Navbar Badge:** `TokenTrim` `by Meterline` | Right pill: `• Free • No login required`
- **H1 Headline:** `Stop overpaying for LLM API calls`
- **Subheadline:** `Compare model downgrades, smart routing, prompt caching, and batch pricing across six major providers—with deterministic math and zero double-counting.`
- **Trust Strip:** `✓ 6 providers` · `✓ 18 models` · `✓ Verified Dec 2026 rates` · `✓ Zero double-counting`

**Why it works:** Developers immediately distrust marketing calculators that require a work email before showing a number or inflate ROI by multiplying overlapping discounts. Leading with *"Free • No login required"*, *"deterministic math"*, and *"zero double-counting"* disarms technical skepticism in the first 3 seconds.

## Plain-English AI Intake Card

- **Heading:** `Describe your workload in plain English (optional)`
- **Subcopy:** `Don't know your exact token counts? Describe your setup and we'll pre-fill the form for you to review.`
- **Placeholder:** `e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."`
- **1-Click Example Cards:**
  1. `Support Bot + Tagger` — `40k chats · 200k tickets/mo`
  2. `Claude Opus RAG` — `80k queries · 4k in · 60% cached`
  3. `Gemini Code Agent` — `25k runs/mo · 50% overnight`
- **Primary Button:** `Auto-fill form with AI`
- **Graceful Fallback Banner (cap/outage):** `AI intake is temporarily unavailable. Please use the manual form—the cost engine works identically.`

**Why it works:** Cold visitors from Hacker News or Product Hunt rarely type a paragraph into an empty box. The 3 clickable scenario cards reduce time-to-first-value to 2 clicks, while amber `inferred` badges on estimated token fields reinforce transparency instead of black-box AI magic.

## Workload Builder & Sticky Action Dock

- **Quality Requirement Segments:**
  - `Frontier` — `Keep flagship quality`
  - `Good enough` — `Best-value mid-tier`
  - `Cheapest` — `Lowest viable cost`
- **Sticky Dock Summary:** `2 workload lines · Est. current spend: $1,000/mo`
- **Primary CTA:** `Calculate my LLM savings →`

**Why it works:** Updating the baseline `$X/mo` live as users drag the caching/batching sliders or change models gives immediate feedback before they even click Calculate.

## Results & Conversion CTAs

- **High-Savings Callout (`≥ $1,000/mo`):** Dark-slate Meterline card highlighting the flat 20% committed-capacity savings on top of self-serve optimizations, paired with **"Book a savings call"**.
- **Honest Efficiency Banner (`< $50/mo`):** Calm informational banner telling the user their setup is already lean instead of manufacturing fake savings.
- **Public Share CTA:** `Copy public share link` (explicitly noting that public `/r/<slug>` links contain zero email or company PII).
- **Lead Capture Form:** `Email me this breakdown` (optional—never blocks viewing or sharing the report).

## 3 Post-Launch A/B Test Hypotheses

1. **Headline specificity:** Test `"Stop overpaying for LLM API calls"` vs. `"Cut your LLM API bill 40–75% without hurting output quality"` — measure Visitor → Calculation rate.
2. **Pre-loaded results:** Test requiring a click on `Calculate my LLM savings →` vs. rendering a live default calculation on initial load — measure scroll depth and share-link copy rate.
3. **High-savings CTA framing:** Test `"Book a savings call"` vs. `"Lock in 20% off your remaining $X/mo"` (dynamically injecting their exact post-optimization spend) — measure MQL → SQL click-through rate.
