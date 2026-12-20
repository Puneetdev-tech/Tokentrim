"use client";

import { useEffect, useState } from "react";
import { MODELS } from "@/lib/pricing";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/types";

const STORAGE_KEY = "tokentrim_workload_v1";

const DEFAULT_LINE: WorkloadLine = {
  id: "line-1",
  label: "Primary LLM Workload",
  provider: "openai",
  modelId: "gpt-5.6-sol",
  requestsPerMonth: 50_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  cachedPrefixShare: 0.5,
  batchableShare: 0.1,
};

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
          setLines(parsed);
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

  return (
    <div className="space-y-8">
      {/* Plain-English AI Intake */}
      <section
        aria-labelledby="intake-heading"
        className="rounded-xl border border-slate-200 bg-slate-50 p-5"
      >
        <h2 id="intake-heading" className="text-lg font-semibold text-slate-900">
          Describe your workload in plain English (optional)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Don&apos;t know your exact token counts? Describe your setup and we&apos;ll
          pre-fill the form for you to review.
        </p>
        <form onSubmit={handlePlainEnglishSubmit} className="mt-3 space-y-3">
          <textarea
            aria-label="Describe your LLM workload"
            rows={3}
            maxLength={1200}
            value={plainEnglish}
            onChange={(e) => setPlainEnglish(e.target.value)}
            placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-600">
              {plainEnglish.length}/1200 characters
            </span>
            <button
              type="submit"
              disabled={intakeLoading || !plainEnglish.trim()}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {intakeLoading ? "Extracting..." : "Auto-fill form with AI"}
            </button>
          </div>
        </form>

        {intakeMessage && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"
          >
            {intakeMessage}
          </p>
        )}
        {intakeError && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"
          >
            {intakeError}
          </p>
        )}
      </section>

      {/* Manual Workload Lines */}
      <section aria-labelledby="manual-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="manual-heading" className="text-lg font-semibold text-slate-900">
            Workload lines
          </h2>
          <button
            type="button"
            onClick={addLine}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            + Add workload line
          </button>
        </div>

        {lines.map((line, idx) => {
          const providerModels = MODELS.filter(
            (m) => m.provider === line.provider,
          );
          return (
            <div
              key={line.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <input
                  type="text"
                  aria-label="Workload name"
                  value={line.label}
                  onChange={(e) => updateLine(idx, { label: e.target.value })}
                  className="w-full max-w-xs rounded border border-slate-300 px-2.5 py-1 text-sm font-medium text-slate-900"
                />
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLine(idx)}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block text-xs font-medium text-slate-700">
                  Provider
                  <select
                    value={line.provider}
                    onChange={(e) =>
                      updateLine(idx, { provider: e.target.value as ProviderId })
                    }
                    className="mt-1 w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900"
                  >
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="google">Google (Gemini)</option>
                    <option value="mistral">Mistral</option>
                    <option value="deepseek">DeepSeek</option>
                    <option value="groq">Groq (Open-Weight)</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Current Model
                  <select
                    value={line.modelId}
                    onChange={(e) => updateLine(idx, { modelId: e.target.value })}
                    className="mt-1 w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900"
                  >
                    {providerModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Requests / month{" "}
                  {isInferred(line, "requestsPerMonth") && (
                    <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-800">
                      inferred
                    </span>
                  )}
                  <input
                    type="number"
                    min={1}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateLine(idx, {
                        requestsPerMonth: Math.max(1, Number(e.target.value)),
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 p-2 text-sm text-slate-900"
                  />
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Task Type
                  <select
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(idx, { taskType: e.target.value as TaskType })
                    }
                    className="mt-1 w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900"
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
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Avg Input Tokens{" "}
                  {isInferred(line, "avgInputTokens") && (
                    <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-800">
                      inferred
                    </span>
                  )}
                  <input
                    type="number"
                    min={1}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateLine(idx, {
                        avgInputTokens: Math.max(1, Number(e.target.value)),
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 p-2 text-sm text-slate-900"
                  />
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Avg Output Tokens{" "}
                  {isInferred(line, "avgOutputTokens") && (
                    <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-800">
                      inferred
                    </span>
                  )}
                  <input
                    type="number"
                    min={1}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateLine(idx, {
                        avgOutputTokens: Math.max(1, Number(e.target.value)),
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 p-2 text-sm text-slate-900"
                  />
                </label>

                <label className="block text-xs font-medium text-slate-700">
                  Quality Requirement
                  <select
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      updateLine(idx, {
                        qualityRequirement: e.target.value as QualityRequirement,
                      })
                    }
                    className="mt-1 w-full rounded border border-slate-300 bg-white p-2 text-sm text-slate-900"
                  >
                    <option value="must_stay_frontier">Must stay frontier</option>
                    <option value="good_enough">Good enough is fine</option>
                    <option value="cheapest">Cheapest that works</option>
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Cached Prefix %
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.cachedPrefixShare * 100)}
                      onChange={(e) =>
                        updateLine(idx, {
                          cachedPrefixShare:
                            Math.min(100, Math.max(0, Number(e.target.value))) /
                            100,
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-300 p-2 text-sm text-slate-900"
                    />
                  </label>

                  <label className="block text-xs font-medium text-slate-700">
                    Batchable %
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(line.batchableShare * 100)}
                      onChange={(e) =>
                        updateLine(idx, {
                          batchableShare:
                            Math.min(100, Math.max(0, Number(e.target.value))) /
                            100,
                        })
                      }
                      className="mt-1 w-full rounded border border-slate-300 p-2 text-sm text-slate-900"
                    />
                  </label>
                </div>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => onCalculate(lines)}
          className="w-full rounded-xl bg-emerald-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          Calculate my LLM savings
        </button>
      </section>
    </div>
  );
}
