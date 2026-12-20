import { TokenTrimApp } from "@/components/TokenTrimApp";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
      <header className="mb-10 space-y-3">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          No login required
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Stop overpaying for LLM API calls
        </h1>
        <p className="max-w-2xl text-base text-slate-600">
          Compare model downgrades, smart routing, prompt caching, and batch
          pricing across six major providers—with zero double-counting.
        </p>
      </header>

      <TokenTrimApp />
    </main>
  );
}
