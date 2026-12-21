# Plain-English Intake Prompts & Validation

TokenTrim uses an LLM in **exactly one place**: `POST /api/intake` (`src/app/api/intake/route.ts`), which converts a user's plain-English workload description into structured `WorkloadLine[]` JSON for review before calculation. All cost math and recommendations are 100% deterministic TypeScript (`src/lib/cost-engine.ts`).

## Model & Parameters

- **Endpoint:** Groq OpenAI-compatible API (`https://api.groq.com/openai/v1/chat/completions`, authenticated via `GROQ_API_KEY`)
- **Model:** `openai/gpt-oss-20b` (small, fast, low cost—extraction does not require a frontier model)
- **Output mode:** `response_format: { type: "json_object" }`
- **Token cap:** `max_tokens: 1600`
- **Timeout:** 12 seconds via `AbortController`
- **Input cap:** 1,200 characters max

## System Prompt (Verbatim from `src/app/api/intake/route.ts`)

```text
You convert plain-English descriptions of LLM workloads into strict JSON.
Return ONLY a JSON object matching:
{
  "lines": [
    {
      "id": "line-1",
      "label": "Short name",
      "provider": "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq",
      "modelId": "<exact id from list>",
      "requestsPerMonth": integer,
      "avgInputTokens": integer,
      "avgOutputTokens": integer,
      "taskType": "chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic",
      "qualityRequirement": "must_stay_frontier" | "good_enough" | "cheapest",
      "cachedPrefixShare": number between 0 and 1,
      "batchableShare": number between 0 and 1,
      "inferredFields": ["list of any fields you estimated because the user did not state them"]
    }
  ],
  "notes": "Brief note on assumptions"
}
Valid provider:modelId pairs: <dynamically injected from MODELS>.
If the user mentions "GPT-4-class", map to openai / gpt-6.3-astra. Never invent model IDs.
```
