# Pricing Sources

Every token rate, prompt-caching multiplier, and batch discount in `src/lib/pricing.ts` (**17 verified active models across 6 providers**, checked `2026-12-21`) is sourced from official provider pricing pages. All rates are in USD per 1M tokens. DeepSeek's official API only publishes 2 active models (`deepseek-v4-pro` and `deepseek-flash`), so no 3rd model was fabricated.

## OpenAI
checked 2026-12-21
- `gpt-6.3-astra` (GPT-6.3 Astra, flagship): input $8.00 / output $40.00 / cached read $0.40 per 1M tokens https://developers.openai.com/api/docs/pricing
- `gpt-6.2-sol` (GPT-6.2 Sol, mid): input $2.00 / output $10.00 / cached read $0.10 per 1M tokens https://developers.openai.com/api/docs/pricing
- `gpt-6-luna` (GPT-6 Luna, small): input $0.10 / output $0.50 / cached read $0.01 per 1M tokens https://developers.openai.com/api/docs/pricing
- Batch API: 50% off input and output for 24-hour async jobs https://developers.openai.com/api/docs/pricing checked 2026-12-21

## Anthropic
checked 2026-12-21
- `claude-opus-5-5` (Claude Opus 5.5, flagship): input $4.00 / output $20.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- `claude-sonnet-5-5` (Claude Sonnet 5.5, mid): input $2.00 / output $10.00 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- `claude-haiku-5-5` (Claude Haiku 5.5, small): input $0.10 / output $0.50 per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing
- Prompt caching: write 1.25x (5-minute TTL: `$5.00`, `$2.50`, `$0.125`) / read `$0.20`, `$0.10`, `$0.01` per 1M tokens https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-21
- Message Batches: 50% off input and output for 24-hour async jobs https://platform.claude.com/docs/en/about-claude/pricing checked 2026-12-21

## Google (Gemini)
checked 2026-12-21
- `gemini-4-carbon` (Gemini 4 Carbon, flagship): input $4.00 / output $20.00 / cached read $0.20 per 1M tokens https://aistudio.google.com/docs/pricing
- `gemini-4-hydrogen` (Gemini 4 Hydrogen, mid): input $1.50 / output $7.50 / cached read $0.075 per 1M tokens https://aistudio.google.com/docs/pricing
- `gemini-3.1-flash-lite` (Gemini 3.1 Flash-Lite, small): input $0.25 / output $1.50 per 1M tokens (caching not modeled) https://aistudio.google.com/docs/pricing
- Batch API: 50% off input and output for 24-hour async jobs https://aistudio.google.com/docs/pricing checked 2026-12-21

## Mistral
checked 2026-12-21
- `mistral-large-4-0` (Mistral Large 4, flagship): input $0.70 / output $2.10 / cached read $0.07 per 1M tokens https://docs.mistral.ai/inference/pricing
- `mistral-5-flash` (Mistral 5 Flash, mid): input $0.21 / output $0.60 / cached read $0.025 per 1M tokens https://docs.mistral.ai/inference/pricing
- `mistral-5-nano` (Mistral 5 Nano, small): input $0.105 / output $0.30 / cached read $0.0125 per 1M tokens https://docs.mistral.ai/inference/pricing
- Batch Processing: 50% off input and output https://docs.mistral.ai/inference/pricing checked 2026-12-21

## DeepSeek
checked 2026-12-21
- `deepseek-v4-pro` (DeepSeek V4 Pro, flagship): peak $1.32 / $3.96, off-peak $0.66 / $1.98, cached off-peak $0.022 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/
- `deepseek-flash` (DeepSeek V4.1 Flash, mid): peak $0.30 / $1.20, off-peak $0.15 / $0.60, cached peak $0.006 per 1M tokens https://api-docs.deepseek.com/quick_start/pricing/
- DeepSeek's official API only publishes 2 active models (`deepseek-v4-pro` and `deepseek-flash`), so no 3rd model was fabricated.
- Off-peak async window: 50% off input and output https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-21

## Groq (Hosted Open-Weight)
checked 2026-12-21
- `qwen/qwen3.8-27b` (Qwen 3.8 27B, flagship): input $0.80 / output $4.00 / cached 50% off input ($0.40), no batch API https://groq.com/pricing
- `openai/gpt-oss-120b` (GPT-OSS 120B, mid): input $0.33 / output $0.71 / cached 50% off input ($0.165), batch 50% non-stacking https://groq.com/pricing
- `openai/gpt-oss-20b` (GPT-OSS 20B, small): input $0.17 / output $0.36 / cached 50% off input ($0.085), batch 50% non-stacking https://groq.com/pricing
