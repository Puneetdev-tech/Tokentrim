# Tests & Verification

TokenTrim runs automated checks via Vitest, TypeScript, ESLint, and GitHub Actions (`.github/workflows/ci.yml`).

## Running Locally

```bash
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
```

## Unit Test Suite (`src/lib/__tests__/cost-engine.test.ts`)

14 passing tests across two suites (6 cost-engine tests + 8 intake validation tests):

### TokenTrim Cost Engine (6)
1. Computes exact baseline monthly token cost from published rates (`gpt-6.3-astra`).
2. Covers all 6 required providers in the pricing catalog.
3. Respects quality requirements when downgrading models.
4. Proves levers are not double-counted (exact additive waterfall identity).
5. Applies Meterline flat 20% committed capacity discount only to post-optimization spend.
6. Flags already-efficient workloads (< $50/mo savings) honestly without inventing savings.

### Plain-English Intake Schema Validation (8)
7. Accepts valid structured LLM intake output.
8. Rejects out-of-range caching/batch shares (`> 1`).
9. Rejects unknown providers or empty line arrays.
10. Enforces mutually exclusive downgrade vs. routing (never both `> 0`).
11. Excludes `optionalFrontierRoutingSavings` from headline totals on `must_stay_frontier`.
12. Rejects malformed enums and non-positive `requestsPerMonth` / `avgInputTokens`.
13. Catches hallucinated `modelId`s and provider/model mismatches via `MODEL_BY_ID`.
14. Never routes `good_enough` traffic to a small model below the task quality threshold.

## Continuous Integration

`.github/workflows/ci.yml` runs `npm ci`, `npx tsc --noEmit`, `npm run lint`, and `npx vitest run` on every push and pull request targeting `main` using Node.js 20.
