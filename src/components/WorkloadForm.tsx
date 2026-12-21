"use client";

import { useEffect, useState } from "react";
import { calculateBaseMonthlyCost } from "@/lib/cost-engine";
import { MODEL_BY_ID, MODELS } from "@/lib/pricing";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";

const STORAGE_KEY = "tokentrim_workload_v1";

const EXAMPLE_PRESETS = [
  {
    title: "Support Bot + Tagger",
    spec: "40k chats · 200k tickets/mo",
    prompt:
      "Support bot (40k chats/mo, GPT-4-class, long system prompt) + nightly 200k ticket tagger",
  },
  {
    title: "Claude Opus RAG",
    spec: "80k queries · 4k in · 60% cached",
    prompt:
      "RAG Q&A app on Claude Opus 5.5, 80k queries/mo, 4k input tokens, 60% shared context",
  },
  {
    title: "Gemini Code Agent",
    spec: "25k runs/mo · 50% overnight",
    prompt:
      "Internal code review agent on Gemini 3.1 Pro, 25k runs/mo, half can run overnight",
  },
];

const QUALITY_OPTIONS: {
  value: QualityRequirement;
  label: string;
  subtitle: string;
}[] = [
  {
    value: "must_stay_frontier",
    label: "Frontier",
    subtitle: "Keep flagship quality",
  },
  {
    value: "good_enough",
    label: "Good enough",
    subtitle: "Best-value mid-tier",
  },
  {
    value: "cheapest",
    label: "Cheapest",
    subtitle: "Lowest viable cost",
  },
];

const DEFAULT_LINE: WorkloadLine = {
  id: "line-1",
  label: "Primary LLM Workload",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 50_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  cachedPrefixShare: 0.5,
  batchableShare: 0.1,
};

const fmtCurrency = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: n < 10 ? 2 : 0,
  }).format(n);

const CARD_SURFACE =
  "rounded-2xl border border-slate-200/80 bg-white/95 backdrop-blur-sm shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.08)]";

const FIELD_CLASS =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs transition-colors motion-reduce:transition-none focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20";

function SelectChevron() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 8 4 4 4-4" />
    </svg>
  );
}

interface Props {
  onCalculate: (lines: WorkloadLine[]) => void;
}

export function WorkloadForm({ onCalculate }: Props) {
  const [lines, setLines] = useState<WorkloadLine[]>([DEFAULT_LINE]);
  const [hydrated, setHydrated] = useState(false);

  const [plainEnglish, setPlainEnglish] = useState("");
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeMessage, setIntakeMessage] = useState<string | null>(null);
  const [intakeError, setIntakeError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const sanitized = parsed.filter(
            (item): item is WorkloadLine =>
              Boolean(item) &&
              typeof item.modelId === "string" &&
              MODEL_BY_ID[item.modelId]?.provider === item.provider,
          );
          if (sanitized.length > 0) {
            setLines(sanitized);
          }
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore quota errors
    }
  }, [lines, hydrated]);

  async function handlePlainEnglishSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!plainEnglish.trim()) return;

    setIntakeLoading(true);
    setIntakeError(null);
    setIntakeMessage(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plainEnglish }),
      });
      const data = await res.json();

      if (!res.ok || data.fallbackToManual) {
        setIntakeError(
          data.error ||
            "AI intake is unavailable. Please edit the manual form below.",
        );
        return;
      }

      setLines(data.lines);
      setIntakeMessage(
        data.notes
          ? `Extracted ${data.lines.length} workload line(s). Review inferred fields below before calculating. Note: ${data.notes}`
          : `Extracted ${data.lines.length} workload line(s). Review and edit any inferred fields below before calculating.`,
      );
    } catch {
      setIntakeError(
        "Network error reaching AI intake. You can still use the manual form below.",
      );
    } finally {
      setIntakeLoading(false);
    }
  }

  function updateLine(index: number, patch: Partial<WorkloadLine>) {
    setLines((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const next = { ...item, ...patch };
        // If provider changes, auto-select first model for that provider
        if (patch.provider && patch.provider !== item.provider) {
          const firstForProvider = MODELS.find(
            (m) => m.provider === patch.provider,
          );
          if (firstForProvider) next.modelId = firstForProvider.id;
        }
        return next;
      }),
    );
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      {
        ...DEFAULT_LINE,
        id: `line-${Date.now()}`,
        label: `Workload ${prev.length + 1}`,
      },
    ]);
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  const isInferred = (line: WorkloadLine, field: string) =>
    line.inferredFields?.includes(field);

  const lineBaselines = lines.map((line) => {
    const model = MODEL_BY_ID[line.modelId];
    return model
      ? calculateBaseMonthlyCost(
          model,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens,
        )
      : 0;
  });
  const totalBaselineSpend = lineBaselines.reduce((sum, n) => sum + n, 0);

  return (
    <div className="space-y-7">
      {/* Plain-English AI Intake Card */}
      <section
        aria-labelledby="intake-heading"
        className={`overflow-hidden ${CARD_SURFACE}`}
      >
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500"
        />
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
              </svg>
            </span>
            <div>
              <h2
                id="intake-heading"
                className="text-base font-semibold tracking-tight text-slate-950 sm:text-lg"
              >
                Describe your workload in plain English (optional)
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Don&apos;t know your exact token counts? Describe your setup and
                we&apos;ll pre-fill the form for you to review.
              </p>
            </div>
          </div>

          <form onSubmit={handlePlainEnglishSubmit} className="mt-4 space-y-3">
            <textarea
              aria-label="Describe your LLM workload"
              rows={2}
              maxLength={1200}
              value={plainEnglish}
              onChange={(e) => setPlainEnglish(e.target.value)}
              placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              className="w-full rounded-xl border border-slate-300 bg-slate-50/70 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-500 transition-colors motion-reduce:transition-none focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />

            {/* Horizontal 3-Column Example Mini-Cards */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-600">
                Try an example:
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {EXAMPLE_PRESETS.map((preset) => {
                  const isActive = plainEnglish === preset.prompt;
                  return (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() => setPlainEnglish(preset.prompt)}
                      className={`group relative rounded-xl border px-3.5 py-2.5 pr-8 text-left transition-all duration-200 motion-reduce:transition-none ${
                        isActive
                          ? "border-emerald-500 bg-emerald-50/70 shadow-xs"
                          : "border-slate-200 bg-slate-50/70 hover:border-emerald-400 hover:bg-emerald-50/40"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute right-3 top-2.5 text-xs font-medium text-slate-400 transition-transform duration-200 motion-reduce:transition-none group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-600"
                      >
                        ↗
                      </span>
                      <span className="block text-xs font-semibold text-slate-900 group-hover:text-emerald-900">
                        {preset.title}
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-slate-600">
                        {preset.spec}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="font-mono text-xs tabular-nums text-slate-600">
                {plainEnglish.length}/1200 characters
              </span>
              <button
                type="submit"
                disabled={intakeLoading || !plainEnglish.trim()}
                className="inline-flex items-center gap-2 rounded-lg border border-transparent bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors motion-reduce:transition-none hover:bg-emerald-700 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none disabled:opacity-100"
              >
                {intakeLoading ? "Extracting..." : "Auto-fill form with AI"}
              </button>
            </div>
          </form>

          {intakeMessage && (
            <p
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
            >
              {intakeMessage}
            </p>
          )}
          {intakeError && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
            >
              {intakeError}
            </p>
          )}
        </div>
      </section>

      {/* Manual Workload Lines */}
      <section aria-labelledby="manual-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="manual-heading"
            className="text-lg font-semibold tracking-tight text-slate-950"
          >
            Workload lines
          </h2>
          <button
            type="button"
            onClick={addLine}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition-colors motion-reduce:transition-none hover:border-slate-400 hover:bg-slate-50"
          >
            <span aria-hidden="true" className="text-base leading-none">
              +
            </span>
            Add workload line
          </button>
        </div>

        {lines.map((line, idx) => {
          const providerModels = MODELS.filter(
            (m) => m.provider === line.provider,
          );
          const baselineMonthly = lineBaselines[idx];
          const cachedPct = Math.round(line.cachedPrefixShare * 100);
          const batchPct = Math.round(line.batchableShare * 100);

          return (
            <div key={line.id} className={`${CARD_SURFACE} p-5 sm:p-6`}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="inline-flex h-6 shrink-0 items-center justify-center rounded-md bg-slate-900 px-2 font-mono text-xs font-semibold tabular-nums text-white">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    aria-label="Workload name"
                    value={line.label}
                    onChange={(e) => updateLine(idx, { label: e.target.value })}
                    className="w-full max-w-sm rounded-md border border-transparent bg-transparent px-2 py-1 text-base font-semibold text-slate-950 transition-colors motion-reduce:transition-none hover:border-slate-200 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-slate-800">
                    {fmtCurrency(baselineMonthly)}/mo
                  </span>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(idx)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-rose-700 transition-colors motion-reduce:transition-none hover:bg-rose-50 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Row 1: Provider, Model, Task, Requests */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block text-xs font-medium text-slate-700">
                  Provider
                  <div className="relative mt-1.5">
                    <select
                      value={line.provider}
                      onChange={(e) =>
                        updateLine(idx, {
                          provider: e.target.value as ProviderId,
                        })
                      }
                      className={`${FIELD_CLASS} appearance-none pr-9`}
                    >
                      <option value="openai">OpenAI</option>
                      <option value="anthropic">Anthropic</option>
                      <option value="google">Google (Gemini)</option>
                      <option value="mistral">Mistral</option>
                      <option value="deepseek">DeepSeek</option>
                      <option value="groq">Groq (Open-Weight)</option>
                    </select>
                    <SelectChevron />
                  </div>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Current Model
                  <div className="relative mt-1.5">
                    <select
                      value={line.modelId}
                      onChange={(e) =>
                        updateLine(idx, { modelId: e.target.value })
                      }
                      className={`${FIELD_CLASS} appearance-none pr-9`}
                    >
                      {providerModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                        </option>
                      ))}
                    </select>
                    <SelectChevron />
                  </div>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Task Type
                  <div className="relative mt-1.5">
                    <select
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(idx, {
                          taskType: e.target.value as TaskType,
                        })
                      }
                      className={`${FIELD_CLASS} appearance-none pr-9`}
                    >
                      <option value="chat">Chat</option>
                      <option value="classification_extraction">
                        Classification / Extraction
                      </option>
                      <option value="summarisation">Summarisation</option>
                      <option value="code_generation">Code Generation</option>
                      <option value="rag_qa">RAG / Q&amp;A</option>
                      <option value="agentic">Agentic / Multi-step</option>
                    </select>
                    <SelectChevron />
                  </div>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Requests / month{" "}
                  {isInferred(line, "requestsPerMonth") && (
                    <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                      inferred
                    </span>
                  )}
                  <div className="relative mt-1.5">
                    <input
                      type="number"
                      min={1}
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(idx, {
                          requestsPerMonth: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className={`${FIELD_CLASS} pr-12 font-mono tabular-nums`}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400"
                    >
                      /mo
                    </span>
                  </div>
                </label>
              </div>

              {/* Row 2: Tokens + Tactile Range Sliders */}
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block text-xs font-medium text-slate-700">
                  Avg Input Tokens{" "}
                  {isInferred(line, "avgInputTokens") && (
                    <span className="ml-1 rounded bg-amber-100 px-1 py-0.5 text-[10px] font-semibold text-amber-900">
                      inferred
                    </span>
                  )}
                  <div className="relative mt-1.5">
                    <input
                      type="number"
                      min={1}
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(idx, {
                          avgInputTokens: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className={`${FIELD_CLASS} pr-12 font-mono tabular-nums`}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400"
                    >
                      tok
                    </span>
                  </div>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Avg Output Tokens{" "}
                  {isInferred(line, "avgOutputTokens") && (
                    <span className="ml-1 rounded bg-amber-100 px-1 py-0.5 text-[10px] font-semibold text-amber-900">
                      inferred
                    </span>
                  )}
                  <div className="relative mt-1.5">
                    <input
                      type="number"
                      min={1}
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(idx, {
                          avgOutputTokens: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className={`${FIELD_CLASS} pr-12 font-mono tabular-nums`}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400"
                    >
                      tok
                    </span>
                  </div>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  <span className="flex items-center justify-between gap-1">
                    <span>Cached prefix</span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-800 ring-1 ring-emerald-200/80">
                      {cachedPct}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={cachedPct}
                    onChange={(e) =>
                      updateLine(idx, {
                        cachedPrefixShare: Number(e.target.value) / 100,
                      })
                    }
                    className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-600"
                  />
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  <span className="flex items-center justify-between gap-1">
                    <span>Batchable</span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-800 ring-1 ring-emerald-200/80">
                      {batchPct}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={batchPct}
                    onChange={(e) =>
                      updateLine(idx, {
                        batchableShare: Number(e.target.value) / 100,
                      })
                    }
                    className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-emerald-600"
                  />
                </label>
              </div>

              {/* Row 3: Full-Width Balanced 3-Segment Quality Requirement Control */}
              <div className="mt-5 border-t border-slate-100 pt-5 sm:col-span-2">
                <span
                  id={`quality-label-${line.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Quality Requirement
                </span>
                <div
                  role="group"
                  aria-labelledby={`quality-label-${line.id}`}
                  className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3"
                >
                  {QUALITY_OPTIONS.map((opt) => {
                    const active = line.qualityRequirement === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updateLine(idx, { qualityRequirement: opt.value })
                        }
                        className={`rounded-xl border px-4 py-2.5 text-left transition-all duration-150 motion-reduce:transition-none ${
                          active
                            ? "border-slate-950 bg-slate-950 text-white shadow-sm"
                            : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        <span className="block text-sm font-semibold">
                          {opt.label}
                        </span>
                        <span
                          className={`mt-0.5 block text-xs ${
                            active ? "text-slate-300" : "text-slate-600"
                          }`}
                        >
                          {opt.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}

        {/* Sticky Bottom Action Dock */}
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/90 px-5 py-3.5 shadow-lg backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-medium text-slate-700">
              {lines.length} workload line{lines.length === 1 ? "" : "s"}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              •
            </span>
            <span className="text-slate-600">
              Est. current spend:{" "}
              <strong className="font-mono font-semibold tabular-nums text-slate-950">
                {fmtCurrency(totalBaselineSpend)}/mo
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => onCalculate(lines)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors motion-reduce:transition-none hover:bg-slate-800 sm:w-auto"
          >
            Calculate my LLM savings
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
          </button>
        </div>
      </section>
    </div>
  );
}
