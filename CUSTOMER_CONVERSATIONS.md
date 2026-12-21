# Customer Conversations

## Status: Incomplete (0 of 3 Real Conversations Completed)

This requirement is **incomplete** at the time of submission. Because the build was compressed into the final stretch of the six-day window, I was unable to schedule and conduct three genuine 10–15 minute conversations with engineering leads or founders paying for LLM APIs before the deadline.

Per the brief's ground rules, **no interviews, personas, or quotes have been fabricated.** Leaving this section transparently incomplete is preferable to inventing user research.

## Prepared Interview Guide & Validation Hypotheses

Although the calls did not take place before submission, below is the exact 10–15 minute script and validation plan prepared for live walkthroughs on `https://tokentrim-indol-omega.vercel.app`:

### Target Interviewee Criteria
- Engineers, technical founders, or engineering leads currently paying **$500+/month** across OpenAI, Anthropic, Google, Mistral, DeepSeek, or Groq.

### Interview Script (10–15 Minutes)
1. **Current spend & workflow (2 min):** Which LLM APIs are you paying for right now, roughly what was last month's bill, and when did you last revisit your model selection?
2. **Baseline friction (2 min):** Have you tried estimating prompt caching or batch savings before? What stopped you from acting on it?
3. **Live walkthrough on TokenTrim (5 min):** *(Have them enter one real workload via plain-English AI intake or sliders.)* Where did you hesitate, disagree with an inferred assumption, or distrust a dollar figure?
4. **Shareability check (3 min):** Would you drop this `/r/<slug>` link into your `#engineering` or `#finance` Slack channel? What would make you hesitant to share it?
5. **Meterline conversion check (3 min):** Looking at the `≥ $1,000/mo` Meterline committed-capacity callout, what proof or detail would you need before booking a call?

### Three Product Hypotheses I Wanted to Test
1. **Input friction vs. trust:** Do users prefer editing `inferred` fields from plain-English AI intake, or do they jump straight to manual model dropdowns and sliders because they already know their monthly spend?
2. **Model-tier skepticism:** When TokenTrim recommends downgrading from a flagship to a mid-tier model for classification or extraction, is a static benchmark link (`MODEL_TIERS.md`) enough—or do engineers refuse to switch without side-by-side prompt testing?
3. **Meterline credibility:** Does showing a flat 20% committed-capacity discount feel believable without explaining how committed pools work (minimum spend, lock-in period, latency overhead)?

### Planned Next Step Post-Submission
Run these three conversations with paying API users first, log direct quotes and surprises here, and prioritize the highest-friction gap—likely either CSV usage import from OpenAI/Anthropic billing exports or a tightly capped side-by-side prompt spot-check.
