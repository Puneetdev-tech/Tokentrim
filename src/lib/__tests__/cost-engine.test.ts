import { describe, expect, it } from "vitest";
import {
  analyzeWorkloadLine,
  calculateBaseMonthlyCost,
  calculateCostReport,
} from "../cost-engine";
import { MODELS, MODEL_BY_ID, getModelOrThrow } from "../pricing";
import { IntakeResponseSchema, type WorkloadLine } from "../types";

const baseLine: WorkloadLine = {
  id: "line-1",
  label: "Support Chat Bot",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 100_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  cachedPrefixShare: 0.6,
  batchableShare: 0.2,
};

describe("TokenTrim Cost Engine", () => {
  it("1. computes exact baseline monthly token cost from published rates", () => {
    const astra = getModelOrThrow("gpt-6.3-astra");
    // 100k * 2000 = 200M input tokens * $8/1M = $1600
    // 100k * 500  = 50M output tokens * $40/1M = $2000
    const cost = calculateBaseMonthlyCost(astra, 100_000, 2_000, 500);
    expect(cost).toBeCloseTo(3600, 2);
  });

  it("2. covers all 6 required providers in the pricing catalog", () => {
    const providers = new Set(MODELS.map((m) => m.provider));
    expect(providers).toEqual(
      new Set(["openai", "anthropic", "google", "mistral", "deepseek", "groq"]),
    );
  });

  it("3. respects quality requirements when downgrading models", () => {
    const frontierLine: WorkloadLine = {
      ...baseLine,
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      cachedPrefixShare: 0,
      batchableShare: 0,
    };
    const result = analyzeWorkloadLine(frontierLine);
    const recommended = getModelOrThrow(result.recommendedModelId);
    expect(recommended.taskScores.code_generation).toBe(3);
    expect(result.topOptions.length).toBeGreaterThanOrEqual(3);
  });

  it("4. proves levers are NOT double-counted (exact additive waterfall identity)", () => {
    const result = analyzeWorkloadLine(baseLine);

    // Caching must NOT be calculated on the original expensive model ($4/1M);
    // sum of all self-serve levers must equal currentMonthlyCost - selfServeOptimizedCost
    const sumSelfServeLevers =
      result.levers.downgrade +
      result.levers.routing +
      result.levers.caching +
      result.levers.batch;

    expect(sumSelfServeLevers).toBeCloseTo(result.totalSelfServeSavings, 1);
    expect(
      result.currentMonthlyCost - sumSelfServeLevers,
    ).toBeCloseTo(result.selfServeOptimizedCost, 1);

    // Caching savings on the downgraded/routed model must be strictly smaller
    // than naive caching savings on the original GPT-6.3 Astra model
    const naiveOriginalCacheSavings =
      ((baseLine.requestsPerMonth *
        baseLine.avgInputTokens *
        baseLine.cachedPrefixShare) /
        1_000_000) *
      (8.0 - 0.4);
    expect(result.levers.caching).toBeLessThan(naiveOriginalCacheSavings);
  });

  it("5. applies Meterline flat 20% committed capacity discount only to post-optimization spend", () => {
    const report = calculateCostReport([baseLine]);
    expect(report.leverTotals.committedCapacity).toBeCloseTo(
      report.selfServeMonthlySpend * 0.2,
      1,
    );
    expect(report.optimizedMonthlySpend).toBeCloseTo(
      report.selfServeMonthlySpend * 0.8,
      1,
    );
    expect(report.highSavingsLead).toBe(true);
  });

  it("6. flags already-efficient workloads (< $50/mo savings) honestly without inventing savings", () => {
    const efficientLine: WorkloadLine = {
      id: "line-small",
      label: "Tiny Tagging Job",
      provider: "mistral",
      modelId: "mistral-5-nano",
      requestsPerMonth: 10_000,
      avgInputTokens: 300,
      avgOutputTokens: 50,
      taskType: "classification_extraction",
      qualityRequirement: "cheapest",
      cachedPrefixShare: 0,
      batchableShare: 0,
    };
    const report = calculateCostReport([efficientLine]);
    expect(report.alreadyEfficient).toBe(true);
    expect(report.highSavingsLead).toBe(false);
    expect(report.lines[0].levers.downgrade).toBe(0);
    expect(report.lines[0].levers.routing).toBe(0);
  });
});

describe("Plain-English Intake Schema Validation", () => {
  it("7. accepts valid structured LLM intake output", () => {
    const llmOutput = {
      lines: [
        {
          id: "support-bot",
          label: "Support Bot",
          provider: "openai",
          modelId: "gpt-6.3-astra",
          requestsPerMonth: 40_000,
          avgInputTokens: 2_500,
          avgOutputTokens: 400,
          taskType: "chat",
          qualityRequirement: "good_enough",
          cachedPrefixShare: 0.7,
          batchableShare: 0,
          inferredFields: ["avgInputTokens", "avgOutputTokens"],
        },
      ],
      notes: "Assumed 2,500 input tokens for long system prompt.",
    };
    const parsed = IntakeResponseSchema.safeParse(llmOutput);
    expect(parsed.success).toBe(true);
  });

  it("8. rejects out-of-range caching/batch shares so the UI falls back safely", () => {
    const badOutput = {
      lines: [
        {
          ...baseLine,
          cachedPrefixShare: 1.5, // Invalid: > 1
        },
      ],
    };
    const parsed = IntakeResponseSchema.safeParse(badOutput);
    expect(parsed.success).toBe(false);
  });

  it("9. rejects unknown providers or empty line arrays", () => {
    const emptyOutput = { lines: [] };
    expect(IntakeResponseSchema.safeParse(emptyOutput).success).toBe(false);

    const badProvider = {
      lines: [{ ...baseLine, provider: "unknown-corp" }],
    };
    expect(IntakeResponseSchema.safeParse(badProvider).success).toBe(false);
  });

  it("10. enforces mutually exclusive downgrade vs. routing (never both > 0)", () => {
    const lines: WorkloadLine[] = [
      { ...baseLine, qualityRequirement: "good_enough" },
      { ...baseLine, qualityRequirement: "cheapest", taskType: "classification_extraction" },
      { ...baseLine, qualityRequirement: "must_stay_frontier", taskType: "code_generation" },
    ];

    for (const line of lines) {
      const result = analyzeWorkloadLine(line);
      expect(result.levers.downgrade > 0 && result.levers.routing > 0).toBe(false);
    }
  });

  it("11. excludes optional frontier routing savings from headline totals on must_stay_frontier", () => {
    const frontierLine: WorkloadLine = {
      ...baseLine,
      taskType: "code_generation",
      qualityRequirement: "must_stay_frontier",
      cachedPrefixShare: 0,
      batchableShare: 0,
    };
    const result = analyzeWorkloadLine(frontierLine);
    expect(result.recommendedModelId).toBe(frontierLine.modelId);
    expect(result.levers.downgrade).toBe(0);
    expect(result.levers.routing).toBe(0);
    expect(result.optionalFrontierRoutingSavings).toBeGreaterThan(0);
    expect(result.totalSelfServeSavings).toBe(0);
  });

  it("12. rejects malformed enums and non-positive counts in LLM intake output", () => {
    const badTask = {
      lines: [{ ...baseLine, taskType: "magic_reasoning" }],
    };
    expect(IntakeResponseSchema.safeParse(badTask).success).toBe(false);

    const badRequests = {
      lines: [{ ...baseLine, requestsPerMonth: 0 }],
    };
    expect(IntakeResponseSchema.safeParse(badRequests).success).toBe(false);

    const badTokens = {
      lines: [{ ...baseLine, avgInputTokens: -100 }],
    };
    expect(IntakeResponseSchema.safeParse(badTokens).success).toBe(false);
  });

  it("13. catches hallucinated modelIds and provider/model mismatches via MODEL_BY_ID", () => {
    const isCatalogValid = (provider: string, modelId: string) => {
      const model = MODEL_BY_ID[modelId];
      return Boolean(model && model.provider === provider);
    };

    expect(isCatalogValid("openai", "gpt-6.3-astra")).toBe(true);
    expect(isCatalogValid("openai", "gpt-99-imaginary")).toBe(false);
    expect(isCatalogValid("openai", "claude-opus-5-5")).toBe(false);
    expect(isCatalogValid("anthropic", "gpt-6.3-astra")).toBe(false);
  });

  it("14. never routes good_enough traffic to a small model below the task quality threshold", () => {
    const agenticLine: WorkloadLine = {
      ...baseLine,
      taskType: "agentic",
      qualityRequirement: "good_enough",
      cachedPrefixShare: 0,
      batchableShare: 0,
    };
    const result = analyzeWorkloadLine(agenticLine);
    const recommended = getModelOrThrow(result.recommendedModelId);
    expect(recommended.taskScores.agentic).toBeGreaterThanOrEqual(2);
    if (result.routerSmallModelId) {
      const routed = getModelOrThrow(result.routerSmallModelId);
      expect(routed.taskScores.agentic).toBeGreaterThanOrEqual(2);
    }
  });
});
