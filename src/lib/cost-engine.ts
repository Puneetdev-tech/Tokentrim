import { MODELS, getModelOrThrow } from "./pricing";
import type {
  CostReport,
  LineOptimizationResult,
  ModelOption,
  ModelPricing,
  QualityRequirement,
  TaskQualityScore,
  WorkloadLine,
} from "./types";

export const METERLINE_COMMITTED_DISCOUNT = 0.2;
export const CACHE_HIT_RATE = 0.95;
export const CACHE_WRITE_RATE = 0.05;
export const ALREADY_EFFICIENT_THRESHOLD_MONTHLY = 50;
export const HIGH_SAVINGS_LEAD_THRESHOLD_MONTHLY = 1000;

export function requiredScoreForQuality(
  quality: QualityRequirement,
): TaskQualityScore {
  switch (quality) {
    case "must_stay_frontier":
      return 3;
    case "good_enough":
      return 2;
    case "cheapest":
      return 1;
  }
}

export function calculateBaseMonthlyCost(
  model: ModelPricing,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const inputCost =
    ((requestsPerMonth * avgInputTokens) / 1_000_000) * model.inputPer1M;
  const outputCost =
    ((requestsPerMonth * avgOutputTokens) / 1_000_000) * model.outputPer1M;
  return inputCost + outputCost;
}

function calculateCachingSavingsForShare(
  model: ModelPricing,
  line: WorkloadLine,
  trafficShare: number,
): number {
  if (
    trafficShare <= 0 ||
    line.cachedPrefixShare <= 0 ||
    model.cachedInputPer1M === null
  ) {
    return 0;
  }

  const writePrice = model.cacheWritePer1M ?? model.inputPer1M;
  const effectiveCachedRate =
    CACHE_HIT_RATE * model.cachedInputPer1M + CACHE_WRITE_RATE * writePrice;

  const per1MSaving = Math.max(0, model.inputPer1M - effectiveCachedRate);
  const repeatedInputTokens =
    line.requestsPerMonth *
    trafficShare *
    line.avgInputTokens *
    line.cachedPrefixShare;

  return (repeatedInputTokens / 1_000_000) * per1MSaving;
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildTradeOffNote(
  candidate: ModelPricing,
  current: ModelPricing,
  taskScore: TaskQualityScore,
): string {
  if (candidate.id === current.id) {
    return "Your current model—no migration effort required.";
  }
  const tierLabel =
    taskScore === 3 ? "Frontier" : taskScore === 2 ? "Mid-tier" : "Budget";
  const sameProvider =
    candidate.provider === current.provider
      ? "Same provider (drop-in model ID swap)."
      : `Cross-provider switch to ${candidate.provider} (requires SDK/gateway change).`;
  return `${tierLabel} quality for this task. ${sameProvider}`;
}

export interface ExtendedLineResult extends LineOptimizationResult {
  /** Optional routing savings for must_stay_frontier lines (excluded from headline) */
  optionalFrontierRoutingSavings: number;
}

export function analyzeWorkloadLine(
  line: WorkloadLine,
  catalog: ModelPricing[] = MODELS,
): ExtendedLineResult {
  const currentModel = getModelOrThrow(line.modelId);
  const currentMonthlyCost = calculateBaseMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );

  const minScore = requiredScoreForQuality(line.qualityRequirement);
  const eligible = catalog
    .filter((m) => m.taskScores[line.taskType] >= minScore)
    .map((m) => ({
      model: m,
      cost: calculateBaseMonthlyCost(
        m,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      ),
    }))
    .sort((a, b) => a.cost - b.cost);

  // Eligible small models MUST meet the user's task-specific quality threshold.
  const qualifiedSmallModels = catalog
    .filter(
      (m) => m.tier === "small" && m.taskScores[line.taskType] >= minScore,
    )
    .map((m) => ({
      model: m,
      cost: calculateBaseMonthlyCost(
        m,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      ),
    }))
    .sort((a, b) => a.cost - b.cost);
  const cheapestQualifiedSmall = qualifiedSmallModels[0];

  // For optional frontier routing (excluded from headline), allow tier-2+ small models only.
  const optionalSmallModels = catalog
    .filter((m) => m.tier === "small" && m.taskScores[line.taskType] >= 2)
    .map((m) => ({
      model: m,
      cost: calculateBaseMonthlyCost(
        m,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      ),
    }))
    .sort((a, b) => a.cost - b.cost);
  const cheapestOptionalSmall = optionalSmallModels[0];

  // 1. Model Mix: mutually exclusive full downgrade OR routing (never both).
  // For "must_stay_frontier": keep current model; compute routing as optional only.
  let recommendedModel = currentModel;
  let routerSmallModel: ModelPricing | null = null;
  let routedShare = 0;
  let downgradeSavings = 0;
  let routingSavings = 0;
  let optionalFrontierRoutingSavings = 0;

  if (line.qualityRequirement === "must_stay_frontier") {
    if (
      currentModel.tier !== "small" &&
      cheapestOptionalSmall &&
      cheapestOptionalSmall.cost < currentMonthlyCost
    ) {
      // 30% easy traffic routed to a quality-checked small model — optional, NOT in headline
      optionalFrontierRoutingSavings =
        (currentMonthlyCost - cheapestOptionalSmall.cost) * 0.3;
    }
  } else {
    // Compare full downgrade vs. 50/50 routing on current model; pick whichever is cheaper
    const cheapestEligible = eligible[0];
    const fullDowngradeCost =
      cheapestEligible && cheapestEligible.cost < currentMonthlyCost
        ? cheapestEligible.cost
        : currentMonthlyCost;

    const canRoute =
      currentModel.tier !== "small" &&
      cheapestQualifiedSmall !== undefined &&
      cheapestQualifiedSmall.cost < currentMonthlyCost;
    const routedCost = canRoute
      ? currentMonthlyCost * 0.5 + cheapestQualifiedSmall.cost * 0.5
      : currentMonthlyCost;

    if (fullDowngradeCost <= routedCost && fullDowngradeCost < currentMonthlyCost) {
      recommendedModel = cheapestEligible.model;
      downgradeSavings = currentMonthlyCost - fullDowngradeCost;
    } else if (routedCost < currentMonthlyCost && cheapestQualifiedSmall) {
      routerSmallModel = cheapestQualifiedSmall.model;
      routedShare = 0.5;
      routingSavings = currentMonthlyCost - routedCost;
    }
  }

  const primaryShare = 1 - routedShare;
  const primaryPreCacheCost =
    calculateBaseMonthlyCost(
      recommendedModel,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens,
    ) * primaryShare;
  const routedPreCacheCost =
    routerSmallModel && routedShare > 0
      ? calculateBaseMonthlyCost(
          routerSmallModel,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens,
        ) * routedShare
      : 0;

  // 2. Prompt Caching: applied strictly on the chosen model(s)
  const primaryCacheSavings = calculateCachingSavingsForShare(
    recommendedModel,
    line,
    primaryShare,
  );
  const routedCacheSavings = routerSmallModel
    ? calculateCachingSavingsForShare(routerSmallModel, line, routedShare)
    : 0;
  const cachingSavings = primaryCacheSavings + routedCacheSavings;

  const primaryPostCacheCost = primaryPreCacheCost - primaryCacheSavings;
  const routedPostCacheCost = routedPreCacheCost - routedCacheSavings;

  // 3. Batch Pricing: applied strictly to the post-cache residual spend
  const primaryBatchSavings =
    primaryPostCacheCost * line.batchableShare * recommendedModel.batchDiscount;
  const routedBatchSavings = routerSmallModel
    ? routedPostCacheCost * line.batchableShare * routerSmallModel.batchDiscount
    : 0;
  const batchSavings = primaryBatchSavings + routedBatchSavings;

  const selfServeOptimizedCost = Math.max(
    0,
    primaryPostCacheCost + routedPostCacheCost - batchSavings,
  );

  // 4. Meterline Committed Capacity: flat 20% off remaining spend (shown separately)
  const committedCapacitySavings =
    selfServeOptimizedCost * METERLINE_COMMITTED_DISCOUNT;
  const finalMonthlyCostWithMeterline =
    selfServeOptimizedCost - committedCapacitySavings;

  const topOptions: ModelOption[] = eligible.slice(0, 3).map(({ model, cost }) => ({
    modelId: model.id,
    modelName: model.name,
    provider: model.provider,
    tier: model.tier,
    taskScore: model.taskScores[line.taskType],
    monthlyCost: roundCents(cost),
    monthlySavingsVsCurrent: roundCents(Math.max(0, currentMonthlyCost - cost)),
    tradeOff: buildTradeOffNote(
      model,
      currentModel,
      model.taskScores[line.taskType],
    ),
  }));

  const parts: string[] = [];
  if (downgradeSavings > 0) {
    parts.push(`switch to ${recommendedModel.name}`);
  } else if (routingSavings > 0 && routerSmallModel) {
    parts.push(
      `route ${Math.round(routedShare * 100)}% of easy calls to ${routerSmallModel.name}`,
    );
  } else {
    parts.push(`keep ${currentModel.name}`);
  }
  if (cachingSavings > 0) {
    parts.push("enable prompt caching on the repeated prefix");
  }
  if (batchSavings > 0) {
    parts.push(
      `move ${Math.round(line.batchableShare * 100)}% async traffic to Batch API`,
    );
  }

  const totalSelfServeSavings = currentMonthlyCost - selfServeOptimizedCost;
  const totalSavingsWithMeterline =
    currentMonthlyCost - finalMonthlyCostWithMeterline;

  return {
    lineId: line.id,
    label: line.label,
    currentModelId: currentModel.id,
    currentModelName: currentModel.name,
    recommendedModelId: recommendedModel.id,
    recommendedModelName: recommendedModel.name,
    routerSmallModelId: routerSmallModel?.id ?? null,
    routedShare,
    currentMonthlyCost: roundCents(currentMonthlyCost),
    selfServeOptimizedCost: roundCents(selfServeOptimizedCost),
    finalMonthlyCostWithMeterline: roundCents(finalMonthlyCostWithMeterline),
    levers: {
      downgrade: roundCents(downgradeSavings),
      routing: roundCents(routingSavings),
      caching: roundCents(cachingSavings),
      batch: roundCents(batchSavings),
      committedCapacity: roundCents(committedCapacitySavings),
    },
    optionalFrontierRoutingSavings: roundCents(optionalFrontierRoutingSavings),
    totalSelfServeSavings: roundCents(totalSelfServeSavings),
    totalSavingsWithMeterline: roundCents(totalSavingsWithMeterline),
    reason:
      totalSelfServeSavings > 0
        ? `Recommended: ${parts.join(", ")}.`
        : `${currentModel.name} is already cost-optimal for this task and quality bar.`,
    topOptions,
  };
}

export function calculateCostReport(
  lines: WorkloadLine[],
  catalog: ModelPricing[] = MODELS,
): CostReport {
  const results = lines.map((line) => analyzeWorkloadLine(line, catalog));

  const currentMonthlySpend = results.reduce(
    (sum, r) => sum + r.currentMonthlyCost,
    0,
  );
  const selfServeMonthlySpend = results.reduce(
    (sum, r) => sum + r.selfServeOptimizedCost,
    0,
  );
  const optimizedMonthlySpend = results.reduce(
    (sum, r) => sum + r.finalMonthlyCostWithMeterline,
    0,
  );

  const leverTotals = {
    downgrade: roundCents(
      results.reduce((sum, r) => sum + r.levers.downgrade, 0),
    ),
    routing: roundCents(results.reduce((sum, r) => sum + r.levers.routing, 0)),
    caching: roundCents(results.reduce((sum, r) => sum + r.levers.caching, 0)),
    batch: roundCents(results.reduce((sum, r) => sum + r.levers.batch, 0)),
    committedCapacity: roundCents(
      results.reduce((sum, r) => sum + r.levers.committedCapacity, 0),
    ),
  };

  // Headline savings = self-serve savings (Meterline's 20% is shown separately)
  const monthlySelfServeSavings = roundCents(
    currentMonthlySpend - selfServeMonthlySpend,
  );
  const monthlyTotalSavings = roundCents(
    currentMonthlySpend - optimizedMonthlySpend,
  );

  return {
    currentMonthlySpend: roundCents(currentMonthlySpend),
    selfServeMonthlySpend: roundCents(selfServeMonthlySpend),
    optimizedMonthlySpend: roundCents(optimizedMonthlySpend),
    monthlySelfServeSavings,
    monthlyTotalSavings,
    annualSelfServeSavings: roundCents(monthlySelfServeSavings * 12),
    annualTotalSavings: roundCents(monthlyTotalSavings * 12),
    leverTotals,
    leverOrderExplanation: [
      "1. Model mix: picks the cheaper of a full downgrade or 50/50 routing—never both. 'Must stay frontier' lines keep their model and show routing as optional.",
      "2. Prompt caching: applies the chosen model's real cache read/write rates (95% hit / 5% write) to the repeated input prefix.",
      "3. Batch pricing: applies the chosen model's async/off-peak discount strictly to the post-cache residual spend.",
      "4. Meterline committed capacity: flat 20% off remaining spend, displayed separately from your self-serve headline savings.",
    ],
    alreadyEfficient:
      monthlySelfServeSavings < ALREADY_EFFICIENT_THRESHOLD_MONTHLY,
    highSavingsLead:
      monthlySelfServeSavings >= HIGH_SAVINGS_LEAD_THRESHOLD_MONTHLY,
    lines: results,
  };
}
