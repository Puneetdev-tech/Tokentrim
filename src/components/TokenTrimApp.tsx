"use client";

import { useRef, useState } from "react";
import { calculateCostReport } from "@/lib/cost-engine";
import type { CostReport, WorkloadLine } from "@/lib/types";
import { ResultsDashboard } from "./ResultsDashboard";
import { WorkloadForm } from "./WorkloadForm";

export function TokenTrimApp() {
  const [workload, setWorkload] = useState<WorkloadLine[] | null>(null);
  const [report, setReport] = useState<CostReport | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  function handleCalculate(lines: WorkloadLine[]) {
    const nextReport = calculateCostReport(lines);
    setWorkload(lines);
    setReport(nextReport);
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function handleReset() {
    setReport(null);
    setWorkload(null);
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <div className="space-y-10">
      <div ref={formRef}>
        <WorkloadForm onCalculate={handleCalculate} />
      </div>

      {report && workload && (
        <div
          ref={resultsRef}
          className="scroll-mt-6 space-y-4 border-t border-slate-200 pt-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">
              Your deterministic savings report
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="text-sm font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900"
            >
              Reset / edit workload
            </button>
          </div>
          <ResultsDashboard report={report} workload={workload} />
        </div>
      )}
    </div>
  );
}
