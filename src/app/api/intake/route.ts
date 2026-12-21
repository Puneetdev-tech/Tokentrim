import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { IntakeResponseSchema } from "@/lib/types";
import { MODELS, MODEL_BY_ID } from "@/lib/pricing";
import { getSupabaseAdmin } from "@/lib/server-clients";

export const runtime = "nodejs";

const MAX_INPUT_CHARS = 1200;
const MAX_REQUESTS_PER_HOUR = 10;
const WORST_CASE_COST_USD = 0.005; // ~1k input + 1k output on a small model
const DAILY_CAP_USD = 2.0;

const ALLOWED_MODEL_IDS = MODELS.map((m) => `${m.provider}:${m.id}`).join(", ");

const SYSTEM_PROMPT = `You convert plain-English descriptions of LLM workloads into strict JSON.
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
Valid provider:modelId pairs: ${ALLOWED_MODEL_IDS}.
If the user mentions "GPT-4-class", map to openai / gpt-6.3-astra. Never invent model IDs.`;

function hashIp(req: NextRequest): string {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 24);
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const body = await req.json().catch(() => null);
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";

    if (!description || description.length > MAX_INPUT_CHARS) {
      return NextResponse.json(
        {
          fallbackToManual: true,
          error: `Please enter a description between 1 and ${MAX_INPUT_CHARS} characters.`,
        },
        { status: 400 },
      );
    }

    // 1. Atomic per-IP rate limit (1-hour bucket, no check-then-upsert race)
    const ipHash = hashIp(req);
    const windowStart = new Date();
    windowStart.setMinutes(0, 0, 0);

    const { data: allowed, error: rlErr } = await supabase.rpc(
      "consume_rate_limit",
      {
        p_ip_hash: ipHash,
        p_endpoint: "intake",
        p_window_start: windowStart.toISOString(),
        p_max_requests: MAX_REQUESTS_PER_HOUR,
      },
    );

    if (rlErr) {
      console.error("consume_rate_limit error:", rlErr);
      return NextResponse.json(
        {
          fallbackToManual: true,
          error:
            "AI intake is temporarily unavailable. Please use the manual form—the cost engine works identically.",
        },
        { status: 503 },
      );
    }

    if (!allowed) {
      return NextResponse.json(
        {
          fallbackToManual: true,
          error:
            "Hourly AI intake limit reached. You can still fill in your workload manually below.",
        },
        { status: 429 },
      );
    }

    // 2. Reserve worst-case LLM cost before making the external call
    const { data: budgetOk, error: budgetErr } = await supabase.rpc(
      "reserve_llm_budget",
      { p_amount: WORST_CASE_COST_USD, p_daily_cap: DAILY_CAP_USD },
    );

    if (budgetErr) {
      console.error("reserve_llm_budget error:", budgetErr);
      return NextResponse.json(
        {
          fallbackToManual: true,
          error:
            "AI intake is temporarily unavailable. Please use the manual form—the cost engine works identically.",
        },
        { status: 503 },
      );
    }

    if (!budgetOk) {
      return NextResponse.json(
        {
          fallbackToManual: true,
          error:
            "Daily AI intake budget reached ($2/day safety cap). Please use the manual form—the cost engine works identically.",
        },
        { status: 503 },
      );
    }

    // 3. Call small/cheap LLM with strict timeout and JSON mode
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);

    const llmRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        response_format: { type: "json_object" },
        max_tokens: 1600,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: description },
        ],
      }),
    }).finally(() => clearTimeout(timeout));

    if (!llmRes.ok) {
      const errBody = await llmRes.text().catch(() => "");
      console.error("Groq intake API error:", llmRes.status, errBody);
      return NextResponse.json(
        {
          fallbackToManual: true,
          error:
            "AI intake is temporarily unavailable. Please enter your workload manually below.",
        },
        { status: 502 },
      );
    }

    const payload = await llmRes.json();
    const rawContent = payload?.choices?.[0]?.message?.content;
    const parsedJson = JSON.parse(rawContent);
    const validated = IntakeResponseSchema.safeParse(parsedJson);

    if (!validated.success) {
      console.error("Intake Zod validation failed:", validated.error.issues, "raw:", parsedJson);
      return NextResponse.json(
        {
          fallbackToManual: true,
          error:
            "Could not reliably structure that description. Please review or enter your workload manually.",
        },
        { status: 422 },
      );
    }

    const invalidLine = validated.data.lines.find((line) => {
      const model = MODEL_BY_ID[line.modelId];
      return !model || model.provider !== line.provider;
    });

    if (invalidLine) {
      console.error("Intake model/provider mismatch:", invalidLine.provider, invalidLine.modelId);
      return NextResponse.json(
        {
          fallbackToManual: true,
          error:
            "Could not reliably structure that description. Please review or enter your workload manually.",
        },
        { status: 422 },
      );
    }

    return NextResponse.json(validated.data, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        fallbackToManual: true,
        error:
          "AI intake timed out or returned invalid data. Falling back to the manual form.",
      },
      { status: 500 },
    );
  }
}
