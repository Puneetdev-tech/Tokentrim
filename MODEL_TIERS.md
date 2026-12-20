# Model Quality Tiers by Task Type

TokenTrim scores every model on a 1–3 scale per task type (`src/lib/pricing.ts`):
- **Tier 3 (Frontier):** Required when the user selects `must_stay_frontier`.
- **Tier 2 (Strong Mid-Tier):** Eligible when the user selects `good_enough`.
- **Tier 1 (Budget / Fast):** Eligible when the user selects `cheapest`.

## Tier Matrix

| Model | Chat | Classification / Extraction | Summarisation | Code Gen | RAG / Q&A | Agentic |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| GPT-5.6 Sol | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Opus 5.5 | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Sonnet 5.5 | 3 | 3 | 3 | 3 | 3 | 3 |
| Gemini 3.1 Pro | 3 | 3 | 3 | 3 | 3 | 3 |
| DeepSeek V4 Pro | 3 | 3 | 3 | 3 | 3 | 3 |
| GPT-5.6 Terra | 3 | 3 | 3 | 2 | 3 | 2 |
| Mistral Large 4 | 3 | 3 | 3 | 2 | 3 | 2 |
| Gemini 3.8 Flash | 2 | 3 | 3 | 2 | 3 | 2 |
| DeepSeek V4.1 Flash | 2 | 3 | 3 | 2 | 2 | 2 |
| Llama 3.3 70B (Groq) | 2 | 3 | 2 | 2 | 2 | 2 |
| Claude Haiku 5.5 | 2 | 3 | 2 | 2 | 2 | 1 |
| GPT-5.6 Luna | 2 | 3 | 2 | 1 | 2 | 1 |
| Mistral Small 4 | 2 | 2 | 2 | 2 | 2 | 1 |
| GPT-OSS 120B (Groq) | 2 | 2 | 2 | 2 | 2 | 1 |
| Gemini 3.1 Flash-Lite | 2 | 2 | 2 | 1 | 2 | 1 |
| GPT-5 Nano | 1 | 2 | 1 | 1 | 1 | 1 |
| Mistral 5 Nano | 1 | 2 | 1 | 1 | 1 | 1 |
| Llama 3.1 8B Instant (Groq) | 1 | 2 | 1 | 1 | 1 | 1 |

## Public Benchmark & Documentation Sources

- **Chat & general instruction following:** Chatbot Arena (LMSYS) leaderboard — https://lmarena.ai/
- **Code generation & agentic tool use:** SWE-bench Verified & LiveCodeBench — https://www.swebench.com/ and https://livecodebench.github.io/
- **Cross-provider quality vs. price/latency:** Artificial Analysis Intelligence Index — https://artificialanalysis.ai/
- **Provider capability positioning:**
  - OpenAI model guide: https://developers.openai.com/api/docs/models
  - Anthropic model overview: https://platform.claude.com/docs/en/about-claude/models/overview
  - Google Gemini models: https://ai.google.dev/gemini-api/docs/models
  - Mistral models: https://docs.mistral.ai/getting-started/models/models_overview/
  - DeepSeek API docs: https://api-docs.deepseek.com/
  - Groq supported models: https://console.groq.com/docs/models

## Where Engineering Judgment Was Used

1. **Classification / Extraction ceiling:** Structured labeling and entity extraction saturate well below frontier reasoning models. Small/mid models like `claude-haiku-5-5`, `gpt-5.6-luna`, `gemini-3.8-flash`, and `llama-3.3-70b-versatile` are placed in Tier 3 for classification/extraction so users aren't told to keep paying flagship prices for ticket tagging.
2. **Agentic & multi-step conservatism:** Small models fail disproportionately on multi-turn tool-call recovery and schema adherence. All `small` models are capped at Tier 1 for `agentic`, preventing aggressive downgrades on brittle agent loops.
3. **Frontier preservation (`must_stay_frontier`):** Even when a cheaper Tier 3 model exists, `analyzeWorkloadLine` never auto-downgrades a `must_stay_frontier` line—it keeps the current model in the headline and surfaces 30% easy-request routing only as an optional note.
