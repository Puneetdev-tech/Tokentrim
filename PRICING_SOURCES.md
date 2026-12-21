# Pricing Sources

Every token rate, prompt-caching multiplier, and batch discount in `src/lib/pricing.ts` is sourced from official provider pricing pages. All rates are in USD per 1M tokens.

> **Spot-check reminder:** Re-verify these URLs before final submission if a provider updates list pricing mid-week.

## OpenAI
checked 2026-12-20
- `gpt-5.6-sol` (GPT-5.6 Sol, flagship): input $4.00 / output $20.00 per 1M tokens https://developers.openai.com/api/docs/pricing
- `gpt-5.6-terra` (GPT-5.6 Terra, mid): input $2.00 / output $12.00 per 1M tokens https://developers.openai.com/api/docs/pricing
- `gpt-5.6-luna` (GPT-5.6 Luna, small): input $0.20 / output $1.20 per 1M tokens https://developers.openai.com/api/docs/pricing
- `gpt-5-nano` (GPT-5 Nano, small): input $0.05 / output $0.40 per 1M tokens https://developers.openai.com/api/docs/pricing
- Prompt caching: write 1.25x (GPT-5.6 family) or 1.0x (GPT-5 Nano) / read 0.1x input (`$0.40`, `$0.20`, `$0.02`, `$0.005` per 1M tokens) https://developers.openai.com/api/docs/pricing checked 2026-12-20
- Batch API: 50% off input and output for 24-hour async jobs https://developers.openai.com/api/docs/pricing checked 2026-12-20

## Anthropic
checked 2026-12-20
- `claude-opus-5-5` (Claude Opus 5.5, flagship): input $4.00 / output $20.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- `claude-sonnet-5-5` (Claude Sonnet 5.5, mid): input $2.00 / output $10.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- `claude-haiku-5-5` (Claude Haiku 5.5, small): input $0.10 / output $0.50 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- Prompt caching: write 1.25x (5-minute TTL: `$5.00`, `$2.50`, `$0.125`) / read `$0.20`, `$0.10`, `$0.01` per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-20
- Message Batches: 50% off input and output for 24-hour async jobs https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-20

## Google (Gemini)
checked 2026-12-21
- `gemini-3.1-pro-preview` (Gemini 3.1 Pro, flagship): input $2.00 / output $12.00 per 1M tokens (≤ 200k context) https://aistudio.google.com/docs/pricing
- `gemini-3.8-flash` (Gemini 3.8 Flash, mid): input $0.75 / output $3.75 per 1M tokens (intro pricing active through Dec 31, 2026; standard $1.50/$7.50 effective Jan 1, 2027) https://aistudio.google.com/docs/pricing
- `gemini-3.1-flash-lite` (Gemini 3.1 Flash-Lite, small): input $0.25 / output $1.50 per 1M tokens https://aistudio.google.com/docs/pricing
- Prompt caching: write 1.0x / read 0.1x input (`$0.20`, `$0.075`, `$0.025` per 1M tokens) https://aistudio.google.com/docs/pricing checked 2026-12-21
- Batch API: 50% off input and output for 24-hour async jobs https://aistudio.google.com/docs/pricing checked 2026-12-21

## Mistral
checked 2026-12-21
- `mistral-large-4` (Mistral Large 4, flagship): input $0.70 / output $2.10 per 1M tokens https://docs.mistral.ai/inference/pricing
- `mistral-small-4` (Mistral Small 4, mid): input $0.15 / output $0.60 per 1M tokens https://docs.mistral.ai/inference/pricing
- `mistral-5-nano` (Mistral 5 Nano, small): input $0.105 / output $0.30 per 1M tokens (corrected from $0.40) https://docs.mistral.ai/inference/pricing
- Prompt caching: `mistral-large-4` read $0.07 / write $0.70; `mistral-5-nano` read $0.0125 / write $0.105; `mistral-small-4` unsupported (`null` in engine) https://docs.mistral.ai/inference/pricing checked 2026-12-21
- Batch Processing: 50% off input and output https://docs.mistral.ai/inference/pricing checked 2026-12-21

## DeepSeek
checked 2026-12-21
- `deepseek-v4-pro` (DeepSeek V4 Pro, flagship): input $1.32 / output $3.96 per 1M tokens (peak) https://api-docs.deepseek.com/quick_start/pricing/
- `deepseek-flash` (DeepSeek V4.1 Flash, mid): input $0.30 / output $1.20 per 1M tokens (peak) https://api-docs.deepseek.com/quick_start/pricing/
- Legacy `deepseek-chat` has been retired; DeepSeek currently serves only these two active models.
- Prompt caching: write 1.0x / read `$0.044` (V4 Pro) and `$0.006` (Flash) per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-21
- Off-peak async window: 50% off input and output https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-21

## Groq (Hosted Open-Weight)
checked 2026-12-21
- Removed deprecated models: `llama-3.3-70b-versatile` and `llama-3.1-8b-instant` were deprecated June 17, 2026 and decommissioned August 16, 2026 on Groq free/developer tiers.
- `openai/gpt-oss-120b` (GPT-OSS 120B, flagship): input $0.33 / output $0.71 / cached read $0.17 per 1M tokens https://groq.com/pricing
- `openai/gpt-oss-20b` (GPT-OSS 20B, small): input $0.17 / output $0.36 / cached read $0.09 per 1M tokens https://groq.com/pricing
- Groq Batch API: 50% off input and output (24h–7d completion window) https://groq.com/pricing checked 2026-12-21
