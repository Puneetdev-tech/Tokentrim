import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { WorkloadLineSchema } from "@/lib/types";
import { MODEL_BY_ID } from "@/lib/pricing";
import { calculateCostReport } from "@/lib/cost-engine";
import { getSupabaseAdmin } from "@/lib/server-clients";

export const runtime = "nodejs";

const SaveReportSchema = z.object({
  workload: z.array(WorkloadLineSchema).min(1).max(15),
});

export async function POST(req: NextRequest) {
  const supabase = getSupabaseAdmin();
  const body = await req.json().catch(() => null);
  const parsed = SaveReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid workload" }, { status: 400 });
  }

  const invalidLine = parsed.data.workload.find((line) => {
    const model = MODEL_BY_ID[line.modelId];
    return !model || model.provider !== line.provider;
  });
  if (invalidLine) {
    return NextResponse.json(
      { error: "Unknown or mismatched model in workload" },
      { status: 400 },
    );
  }

  // Recompute deterministically on the server so clients can't forge savings
  const report = calculateCostReport(parsed.data.workload);
  const slug = crypto.randomBytes(5).toString("hex");

  const { error } = await supabase.from("reports").insert({
    slug,
    workload_json: parsed.data.workload,
    report_json: report,
    current_monthly_spend: report.currentMonthlySpend,
    monthly_self_serve_savings: report.monthlySelfServeSavings,
    annual_self_serve_savings: report.annualSelfServeSavings,
  });

  if (error) {
    return NextResponse.json({ error: "Failed to save report" }, { status: 500 });
  }

  return NextResponse.json({ slug }, { status: 201 });
}
