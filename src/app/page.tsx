import { TokenTrimApp } from "@/components/TokenTrimApp";

const TRUST_CHIPS = [
  "6 providers",
  "18 models",
  "Verified Dec 2026 rates",
  "Zero double-counting",
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 text-emerald-400 shadow-sm">
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 17 10 11 14 15 20 7" />
                <path d="M16 7h4v4" />
              </svg>
            </span>
            <span className="text-base font-semibold tracking-tight text-slate-950">
              TokenTrim
            </span>
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
              by Meterline
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-emerald-600"
            />
            Free • No login required
          </span>
        </div>
      </header>

      {/* Architectural Dot-Grid Hero + Interactive Optimizer */}
      <main className="relative flex-1 overflow-x-clip">
        {/* Masked dot-grid background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_55%,transparent_100%)]"
        />
        {/* Dual-tone ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-[radial-gradient(ellipse_55%_55%_at_30%_0%,rgba(16,185,129,0.12),transparent_65%),radial-gradient(ellipse_50%_50%_at_72%_0%,rgba(6,182,212,0.09),transparent_65%)]"
        />

        <div className="relative mx-auto max-w-5xl px-4 pb-20 pt-8 sm:pt-10">
          <section className="mb-7 max-w-3xl space-y-3 sm:mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-[2.75rem] sm:leading-[1.08]">
              Stop overpaying for{" "}
              <span className="text-emerald-700">LLM API calls</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Compare model downgrades, smart routing, prompt caching, and batch
              pricing across six major providers—with deterministic math and
              zero double-counting.
            </p>
            <ul className="flex flex-wrap items-center gap-2 pt-0.5">
              {TRUST_CHIPS.map((chip) => (
                <li
                  key={chip}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-xs backdrop-blur-sm"
                >
                  <svg
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-emerald-600"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.6-3.625a1 1 0 1 1 1.42-1.409l2.89 2.91 6.49-6.535a1 1 0 0 1 1.414-.005Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  {chip}
                </li>
              ))}
            </ul>
          </section>

          <TokenTrimApp />
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center">
          <p className="font-medium text-slate-700">
            TokenTrim by Meterline · Deterministic LLM cost optimization
          </p>
          <p>
            Pricing math runs locally with published rates. Public share links
            strip all PII automatically.
          </p>
        </div>
      </footer>
    </div>
  );
}
