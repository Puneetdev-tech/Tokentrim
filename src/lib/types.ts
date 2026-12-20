import { z } from "zod";

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
]);
export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const TaskTypeSchema = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
]);
export type TaskType = z.infer<typeof TaskTypeSchema>;

export const QualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest",
]);
export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;

export type ModelTierClass = "flagship" | "mid" | "small";

/** Quality rating 1 (basic/small), 2 (strong mid-tier), 3 (frontier) per task */
export type TaskQualityScore = 1 | 2 | 3;

export interface ModelPricing {
  id: string;
  provider: ProviderId;
  name: string;
  tier: ModelTierClass;
  inputPer1M: number;
  outputPer1M: number;
  /** Price per 1M cached input read tokens, or null if unsupported */
  cachedInputPer1M: number | null;
  /** Price per 1M cache write tokens (defaults to inputPer1M if no surcharge) */
  cacheWritePer1M: number | null;
  /** Fractional discount for async/batch (or off-peak) traffic, e.g. 0.5 = 50% off */
  batchDiscount: number;
  batchNote: string;
  taskScores: Record<TaskType, TaskQualityScore>;
  sourceUrl: string;
  checkedDate: string;
}

export const WorkloadLineSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(120),
  provider: ProviderIdSchema,
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(400_000),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  /** 0 to 1 share of input tokens that form a repeated prefix */
  cachedPrefixShare: z.number().min(0).max(1),
  /** 0 to 1 share of requests that can wait up to 24 hours */
  batchableShare: z.number().min(0).max(1),
  /** Field names inferred by the LLM during plain-English intake */
  inferredFields: z.array(z.string()).optional(),
});
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const IntakeResponseSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(15),
  notes: z.string().max(400).optional(),
});
export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;

export interface ModelOption {
  modelId: string;
  modelName: string;
  provider: ProviderId;
  tier: ModelTierClass;
  taskScore: TaskQualityScore;
  monthlyCost: number;
  monthlySavingsVsCurrent: number;
  tradeOff: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModelId: string;
  currentModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  routerSmallModelId: string | null;
  routedShare: number;
  currentMonthlyCost: number;
  selfServeOptimizedCost: number;
  finalMonthlyCostWithMeterline: number;
  levers: {
    downgrade: number;
    routing: number;
    caching: number;
    batch: number;
    committedCapacity: number;
  };
  optionalFrontierRoutingSavings?: number;
  totalSelfServeSavings: number;
  totalSavingsWithMeterline: number;
  reason: string;
  topOptions: ModelOption[];
}

export interface CostReport {
  currentMonthlySpend: number;
  selfServeMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySelfServeSavings: number;
  monthlyTotalSavings: number;
  annualSelfServeSavings: number;
  annualTotalSavings: number;
  leverTotals: {
    downgrade: number;
    routing: number;
    caching: number;
    batch: number;
    committedCapacity: number;
  };
  leverOrderExplanation: string[];
  /** True when total monthly savings < $50 */
  alreadyEfficient: boolean;
  /** True when total monthly savings >= $1,000 (triggers Meterline CTA) */
  highSavingsLead: boolean;
  lines: LineOptimizationResult[];
}
