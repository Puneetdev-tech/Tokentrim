"use client";

import { useState } from "react";
import { MODEL_BY_ID } from "@/lib/pricing";
import type { CostReport, ProviderId, WorkloadLine } from "@/lib/types";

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

const CARD_SURFACE =
  "rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-sm shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.08)]";

const PROVIDER_META: Record<
  ProviderId,
  { label: string; dot: string; badge: string }
> = {
  openai: {
    label: "OpenAI",
    dot: "bg-emerald-600",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  anthropic: {
    label: "Anthropic",
    dot: "bg-amber-600",
    badge: "border-amber-200 bg-amber-50 text-amber-900",
  },
  google: {
    label: "Google",
    dot: "bg-sky-600",
    badge: "border-sky-200 bg-sky-50 text-sky-900",
  },
  mistral: {
    label: "Mistral",
    dot: "bg-orange-600",
    badge: "border-orange-200 bg-orange-50 text-orange-900",
  },
  deepseek: {
    label: "DeepSeek",
    dot: "bg-indigo-600",
    badge: "border-indigo-200 bg-indigo-50 text-indigo-900",
  },
  groq: {
    label: "Groq",
    dot: "bg-rose-600",
    badge: "border-rose-200 bg-rose-50 text-rose-900",
  },
};

function ProviderPill({ provider }: { provider: ProviderId }) {
  const meta = PROVIDER_META[provider];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${meta.dot}`}
      />
      {meta.label}
    </span>
  );
}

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
        data?.error ||
          "Could not save your shareable report right now. Please try again.",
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
      tag: "Self-serve",
      amount: report.leverTotals.downgrade,
      color: "bg-emerald-600",
    },
    {
      label: "Smart routing",
      tag: "Self-serve",
      amount: report.leverTotals.routing,
      color: "bg-teal-600",
    },
    {
      label: "Prompt caching",
      tag: "Self-serve",
      amount: report.leverTotals.caching,
      color: "bg-sky-600",
    },
    {
      label: "Batch pricing",
      tag: "Self-serve",
      amount: report.leverTotals.batch,
      color: "bg-indigo-600",
    },
    {
      label: "Meterline committed (20%)",
      tag: "Optional",
      amount: report.leverTotals.committedCapacity,
      color: "bg-slate-800",
    },
  ];
  const maxLever = Math.max(...levers.map((l) => l.amount), 1);
  const totalCombinedSavings = Math.max(report.monthlyTotalSavings, 0);
  const reductionPct =
    report.currentMonthlySpend > 0
      ? Math.round(
          (report.monthlySelfServeSavings / report.currentMonthlySpend) * 100,
        )
      : 0;

  return (
    <div className="space-y-8">
      {/* Asymmetric Bento KPI Grid */}
      <section
        aria-label="Savings summary"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        {/* Left: Obsidian Hero Annual Savings Card */}
        <div className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-[#0B1120] p-6 text-white shadow-xl lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/20 blur-2xl"
          />
          <div className="relative flex h-full flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Annual self-serve savings
              </p>
              {reductionPct > 0 && (
                <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-200 ring-1 ring-emerald-400/40">
                  Save {reductionPct}%
                </span>
              )}
            </div>
            <div>
              <p className="font-mono text-4xl font-bold tracking-tight tabular-nums text-white sm:text-5xl">
                {fmt(report.annualSelfServeSavings)}
              </p>
              <p className="mt-2 font-mono text-xs tabular-nums text-emerald-200">
                +{fmt(report.leverTotals.committedCapacity * 12)}/yr extra with
                Meterline committed
              </p>
            </div>
          </div>
        </div>

        {/* Right: Current & Optimized Light Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          <div className={`${CARD_SURFACE} flex flex-col justify-between p-6`}>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Current monthly spend
            </p>
            <div className="mt-3">
              <p className="font-mono text-3xl font-bold tracking-tight tabular-nums text-slate-950">
                {fmt(report.currentMonthlySpend)}
              </p>
              <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-600">
                {fmt(report.currentMonthlySpend * 12)}/yr baseline
              </p>
            </div>
          </div>

          <div className={`${CARD_SURFACE} flex flex-col justify-between p-6`}>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Optimized monthly spend
            </p>
            <div className="mt-3">
              <p className="font-mono text-3xl font-bold tracking-tight tabular-nums text-emerald-700">
                {fmt(report.selfServeMonthlySpend)}
              </p>
              <p className="mt-1.5 font-mono text-xs tabular-nums text-slate-600">
                {fmt(report.optimizedMonthlySpend)}/mo with Meterline 20%
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Honest <$50/mo Banner OR High-Savings >=$1k/mo Meterline CTA */}
      {report.alreadyEfficient ? (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/90 p-5 text-sky-950 shadow-xs">
          <h2 className="text-base font-semibold">
            Your setup is already efficient
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-sky-900">
            We found less than $50/month in self-serve savings—we won&apos;t
            invent fake optimizations. Leave your email below if you want a
            heads-up when providers drop prices on your stack.
          </p>
        </div>
      ) : report.highSavingsLead ? (
        <div className="rounded-2xl border border-slate-800 border-l-4 border-l-emerald-500 bg-[#0B1120] p-6 text-white shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            High-impact workload (
            <span className="font-mono tabular-nums">
              {fmt(report.monthlySelfServeSavings)}/mo
            </span>{" "}
            savings)
          </p>
          <h2 className="mt-1.5 text-xl font-bold tracking-tight">
            Capture an extra{" "}
            <span className="font-mono tabular-nums text-emerald-300">
              {fmt(report.leverTotals.committedCapacity)}/mo
            </span>{" "}
            with Meterline
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            At your volume, Meterline&apos;s committed-use capacity (20% off
            list) and zero-config routing gateway can cut your bill to{" "}
            <strong className="font-mono tabular-nums text-white">
              {fmt(report.optimizedMonthlySpend)}/mo
            </strong>{" "}
            without rewriting your app.
          </p>
          {!isPublicView && (
            <a
              href="#lead-capture"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-sm transition-colors motion-reduce:transition-none hover:bg-emerald-300"
            >
              Book a savings call
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </a>
          )}
        </div>
      ) : null}

      {/* Lightweight CSS Lever Breakdown Chart */}
      <section className={`${CARD_SURFACE} p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight text-slate-950">
            Monthly savings by lever
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            No double-counting
          </span>
        </div>

        <div className="mt-5 space-y-2.5">
          {levers.map((lever) => {
            const sharePct =
              totalCombinedSavings > 0
                ? Math.round((lever.amount / totalCombinedSavings) * 100)
                : 0;
            return (
              <div
                key={lever.label}
                className="space-y-1.5 rounded-xl px-2.5 py-2 transition-colors motion-reduce:transition-none hover:bg-slate-50/90"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-800">
                      {lever.label}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {lever.tag}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 font-mono tabular-nums">
                    <span className="text-xs text-slate-600">{sharePct}%</span>
                    <span className="font-semibold text-slate-950">
                      {fmt(lever.amount)}/mo
                    </span>
                  </div>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/70">
                  <div
                    className={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${lever.color}`}
                    style={{
                      width: `${lever.amount > 0 ? Math.max(2, Math.round((lever.amount / maxLever) * 100)) : 0}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs text-slate-700">
          <summary className="cursor-pointer font-semibold text-slate-900">
            How we calculate these levers without double-counting
          </summary>
          <ol className="mt-2.5 space-y-1.5 pl-1 text-slate-600">
            {report.leverOrderExplanation.map((item) => (
              <li key={item} className="leading-relaxed">
                {item}
              </li>
            ))}
          </ol>
        </details>
      </section>

      {/* Per-Line Breakdown & Top 3 Options */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold tracking-tight text-slate-950">
          Per-workload breakdown
        </h2>
        {report.lines.map((line) => {
          const currentProvider = MODEL_BY_ID[line.currentModelId]?.provider;
          const recommendedProvider =
            MODEL_BY_ID[line.recommendedModelId]?.provider;

          return (
            <div key={line.lineId} className={`${CARD_SURFACE} p-5 sm:p-6`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-950">
                    {line.label}
                  </h3>
                  {currentProvider && (
                    <ProviderPill provider={currentProvider} />
                  )}
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-emerald-800 ring-1 ring-emerald-200/80">
                  Save {fmt(line.totalSelfServeSavings)}/mo
                </span>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {line.currentModelName} (
                <span className="font-mono tabular-nums">
                  {fmt(line.currentMonthlyCost)}/mo
                </span>
                ) →{" "}
                <strong className="text-slate-950">
                  {line.recommendedModelName}
                </strong>{" "}
                {recommendedProvider &&
                  recommendedProvider !== currentProvider && (
                    <span className="mr-1 align-middle">
                      <ProviderPill provider={recommendedProvider} />
                    </span>
                  )}
                (
                <span className="font-mono font-medium tabular-nums text-emerald-800">
                  {fmt(line.selfServeOptimizedCost)}/mo
                </span>
                ). {line.reason}
              </p>

              {(line.optionalFrontierRoutingSavings ?? 0) > 0 && (
                <p className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  Optional: routing ~30% of simple requests could save an extra{" "}
                  <span className="font-mono font-semibold tabular-nums">
                    {fmt(line.optionalFrontierRoutingSavings ?? 0)}/mo
                  </span>{" "}
                  (excluded from headline because quality is set to &apos;must
                  stay frontier&apos;).
                </p>
              )}

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2.5 pr-4 font-semibold">Option</th>
                      <th className="py-2.5 pr-4 font-semibold">Provider</th>
                      <th className="py-2.5 pr-4 font-semibold">Tier</th>
                      <th className="py-2.5 pr-4 font-semibold">
                        Est. Monthly
                      </th>
                      <th className="py-2.5 font-semibold">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {line.topOptions.map((opt, optIdx) => (
                      <tr
                        key={opt.modelId}
                        className={optIdx === 0 ? "bg-emerald-50/40" : ""}
                      >
                        <td className="py-2.5 pr-4 font-medium text-slate-950">
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            {opt.modelName}
                            {optIdx === 0 && (
                              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                Recommended
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4">
                          <ProviderPill provider={opt.provider} />
                        </td>
                        <td className="py-2.5 pr-4 capitalize text-slate-700">
                          {opt.tier}
                        </td>
                        <td className="py-2.5 pr-4 font-mono font-semibold tabular-nums text-slate-950">
                          {fmt(opt.monthlyCost)}
                        </td>
                        <td className="py-2.5 text-slate-600">
                          {opt.tradeOff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </section>

      {/* Share & Lead Capture (hidden on public read-only view) */}
      {!isPublicView && (
        <section
          id="lead-capture"
          className={`scroll-mt-20 ${CARD_SURFACE} p-6`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-950">
                {report.alreadyEfficient
                  ? "Get notified when prices drop for your stack"
                  : report.highSavingsLead
                    ? "Save your report & book a Meterline savings call"
                    : "Email me this report"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Public share links strip your email and company name
                automatically.
              </p>
            </div>
            <button
              type="button"
              disabled={savingReport}
              onClick={handleCopyShareLink}
              className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 shadow-xs transition-colors motion-reduce:transition-none hover:border-slate-400 hover:bg-slate-100 disabled:opacity-50"
            >
              {savingReport ? "Creating link..." : "Copy public share link"}
            </button>
          </div>

          <form
            onSubmit={handleLeadSubmit}
            className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input
              type="email"
              required
              aria-label="Work email"
              placeholder="Work email *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <input
              type="text"
              aria-label="Company name"
              placeholder="Company (optional)"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <input
              type="text"
              aria-label="Role"
              placeholder="Role (optional)"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <select
              aria-label="Monthly LLM spend band"
              value={spendBand}
              onChange={(e) => setSpendBand(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="<$1k/mo">&lt; $1k / mo</option>
              <option value="$1k-$10k/mo">$1k – $10k / mo</option>
              <option value="$10k-$50k/mo">$10k – $50k / mo</option>
              <option value="$50k+/mo">$50k+ / mo</option>
            </select>
            <button
              type="submit"
              className="h-11 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition-colors motion-reduce:transition-none hover:bg-slate-800 sm:col-span-2 lg:col-span-4"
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
