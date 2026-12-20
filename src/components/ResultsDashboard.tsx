"use client";

import { useState } from "react";
import type { CostReport, WorkloadLine } from "@/lib/types";

interface Props {
  report: CostReport;
  workload: WorkloadLine[];
  isPublicView?: boolean;
  existingSlug?: string;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

export function ResultsDashboard({
  report,
  workload,
  isPublicView = false,
  existingSlug,
}: Props) {
  const [slug, setSlug] = useState<string | null>(existingSlug ?? null);
  const [savingReport, setSavingReport] = useState(false);

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("$1k-$10k/mo");
  const [leadStatus, setLeadStatus] = useState<string | null>(null);
  const [leadError, setLeadError] = useState(false);

  async function ensureSavedSlug(): Promise<string | null> {
    if (slug) return slug;
    setSavingReport(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workload }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.slug) {
        setSlug(data.slug);
        return data.slug;
      }
      setLeadError(true);
      setLeadStatus(
        data?.error || "Could not save your shareable report right now. Please try again.",
      );
      return null;
    } catch {
      setLeadError(true);
      setLeadStatus(
        "Network error while saving your shareable report. Please try again.",
      );
      return null;
    } finally {
      setSavingReport(false);
    }
  }

  async function handleCopyShareLink() {
    setLeadError(false);
    setLeadStatus(null);
    const s = await ensureSavedSlug();
    if (!s) return;
    const url = `${window.location.origin}/r/${s}`;
    await navigator.clipboard.writeText(url);
    setLeadError(false);
    setLeadStatus(`Share link copied: ${url}`);
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLeadError(false);
    setLeadStatus(null);
    const s = await ensureSavedSlug();
    const leadType = report.alreadyEfficient
      ? "price_alert"
      : report.highSavingsLead
        ? "meterline_call"
        : "report_save";

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: s,
          email,
          companyName,
          role,
          spendBand,
          leadType,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setLeadError(false);
        setLeadStatus(
          report.alreadyEfficient
            ? "Subscribed! We'll email you when prices drop for your stack."
            : "Report emailed! Check your inbox for your permanent link.",
        );
        setEmail("");
      } else {
        setLeadError(true);
        setLeadStatus(data?.error || "Could not save right now.");
      }
    } catch {
      setLeadError(true);
      setLeadStatus("Network error submitting your request. Please try again.");
    }
  }

  const levers = [
    {
      label: "Model downgrade",
      amount: report.leverTotals.downgrade,
      color: "bg-emerald-600",
    },
    {
      label: "Smart routing",
      amount: report.leverTotals.routing,
      color: "bg-teal-600",
    },
    {
      label: "Prompt caching",
      amount: report.leverTotals.caching,
      color: "bg-sky-600",
    },
    {
      label: "Batch pricing",
      amount: report.leverTotals.batch,
      color: "bg-indigo-600",
    },
    {
      label: "Meterline committed (20%)",
      amount: report.leverTotals.committedCapacity,
      color: "bg-slate-800",
    },
  ];
  const maxLever = Math.max(...levers.map((l) => l.amount), 1);

  return (
    <div className="space-y-8">
      {/* Headline Numbers */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
            Current monthly spend
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {fmt(report.currentMonthlySpend)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-600">
            Optimized monthly spend
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {fmt(report.selfServeMonthlySpend)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {fmt(report.optimizedMonthlySpend)}/mo with Meterline 20% committed
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
            Annual self-serve savings
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-900">
            {fmt(report.annualSelfServeSavings)}
          </p>
          <p className="mt-1 text-xs text-emerald-800">
            +{fmt(report.leverTotals.committedCapacity * 12)}/yr with Meterline
          </p>
        </div>
      </section>

      {/* Honest <$50/mo Banner OR High-Savings >=$1k/mo Meterline CTA */}
      {report.alreadyEfficient ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-5 text-sky-950">
          <h2 className="text-base font-semibold">Your setup is already efficient</h2>
          <p className="mt-1 text-sm">
            We found less than $50/month in self-serve savings—we won&apos;t invent
            fake optimizations. Leave your email below if you want a heads-up
            when providers drop prices on your stack.
          </p>
        </div>
      ) : report.highSavingsLead ? (
        <div className="rounded-xl border border-slate-900 bg-slate-900 p-6 text-white">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            High-impact workload ({fmt(report.monthlySelfServeSavings)}/mo savings)
          </p>
          <h2 className="mt-1 text-xl font-bold">
            Capture an extra {fmt(report.leverTotals.committedCapacity)}/mo with
            Meterline
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            At your volume, Meterline&apos;s committed-use capacity (20% off list)
            and zero-config routing gateway can cut your bill to{" "}
            <strong>{fmt(report.optimizedMonthlySpend)}/mo</strong> without
            rewriting your app.
          </p>
          {!isPublicView && (
            <a
              href="#lead-capture"
              className="mt-4 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Book a savings call
            </a>
          )}
        </div>
      ) : null}

      {/* Lightweight CSS Lever Breakdown Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">
          Monthly savings by lever (no double-counting)
        </h2>
        <div className="mt-4 space-y-3">
          {levers.map((lever) => (
            <div key={lever.label} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-slate-700">{lever.label}</span>
                <span className="font-semibold text-slate-900">
                  {fmt(lever.amount)}/mo
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${lever.color}`}
                  style={{
                    width: `${Math.max(2, Math.round((lever.amount / maxLever) * 100))}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <ol className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
          {report.leverOrderExplanation.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      </section>

      {/* Per-Line Breakdown & Top 3 Options */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Per-workload breakdown
        </h2>
        {report.lines.map((line) => (
          <div
            key={line.lineId}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold text-slate-900">{line.label}</h3>
              <span className="text-sm font-medium text-emerald-700">
                Save {fmt(line.totalSelfServeSavings)}/mo
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-700">
              {line.currentModelName} ({fmt(line.currentMonthlyCost)}/mo) →{" "}
              <strong>{line.recommendedModelName}</strong> (
              {fmt(line.selfServeOptimizedCost)}/mo). {line.reason}
            </p>
            {(line.optionalFrontierRoutingSavings ?? 0) > 0 && (
              <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Optional: routing ~30% of simple requests could save an extra{" "}
                {fmt(line.optionalFrontierRoutingSavings ?? 0)}/mo (excluded from
                headline because quality is set to &apos;must stay frontier&apos;).
              </p>
            )}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2 pr-4">Option</th>
                    <th className="py-2 pr-4">Tier</th>
                    <th className="py-2 pr-4">Est. Monthly</th>
                    <th className="py-2">Trade-off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {line.topOptions.map((opt) => (
                    <tr key={opt.modelId}>
                      <td className="py-2 pr-4 font-medium text-slate-900">
                        {opt.modelName}
                      </td>
                      <td className="py-2 pr-4 capitalize text-slate-600">
                        {opt.tier}
                      </td>
                      <td className="py-2 pr-4 font-medium text-slate-900">
                        {fmt(opt.monthlyCost)}
                      </td>
                      <td className="py-2 text-slate-600">{opt.tradeOff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>

      {/* Share & Lead Capture (hidden on public read-only view) */}
      {!isPublicView && (
        <section
          id="lead-capture"
          className="rounded-xl border border-slate-200 bg-slate-50 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {report.alreadyEfficient
                  ? "Get notified when prices drop for your stack"
                  : report.highSavingsLead
                    ? "Save your report & book a Meterline savings call"
                    : "Email me this report"}
              </h2>
              <p className="text-xs text-slate-600">
                Public share links strip your email and company name automatically.
              </p>
            </div>
            <button
              type="button"
              disabled={savingReport}
              onClick={handleCopyShareLink}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              {savingReport ? "Creating link..." : "Copy public share link"}
            </button>
          </div>

          <form
            onSubmit={handleLeadSubmit}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input
              type="email"
              required
              aria-label="Work email"
              placeholder="Work email *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
            <input
              type="text"
              aria-label="Company name"
              placeholder="Company (optional)"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
            <input
              type="text"
              aria-label="Role"
              placeholder="Role (optional)"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
            <select
              aria-label="Monthly LLM spend band"
              value={spendBand}
              onChange={(e) => setSpendBand(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="<$1k/mo">&lt; $1k / mo</option>
              <option value="$1k-$10k/mo">$1k – $10k / mo</option>
              <option value="$10k-$50k/mo">$10k – $50k / mo</option>
              <option value="$50k+/mo">$50k+ / mo</option>
            </select>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 sm:col-span-2 lg:col-span-4"
            >
              {report.alreadyEfficient
                ? "Notify me on price drops"
                : "Send report to my email"}
            </button>
          </form>

          {leadStatus && (
            <p
              role={leadError ? "alert" : "status"}
              className={`mt-3 text-sm font-medium ${
                leadError ? "text-rose-700" : "text-emerald-800"
              }`}
            >
              {leadStatus}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
