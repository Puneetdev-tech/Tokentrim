import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { getSupabaseAdmin } from "@/lib/server-clients";
import type { CostReport, WorkloadLine } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getPublicReport(slug: string) {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("reports")
    .select(
      "slug, workload_json, report_json, current_monthly_spend, annual_self_serve_savings",
    )
    .eq("slug", slug)
    .maybeSingle();
  return data;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicReport(slug);
  if (!data) return { title: "Report not found | TokenTrim" };

  const savings = Math.round(
    Number(data.annual_self_serve_savings),
  ).toLocaleString();
  const title = `Save $${savings}/yr on LLM API costs | TokenTrim`;
  const description =
    "Deterministic breakdown of model downgrade, routing, prompt caching, and batch API savings.";

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicReport(slug);
  if (!data) notFound();

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            TokenTrim Cost Report
          </h1>
          <p className="text-sm text-slate-600">
            Public snapshot — email and company details are never included.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Run your own workload
        </Link>
      </div>
      <ResultsDashboard
        report={data.report_json as CostReport}
        workload={data.workload_json as WorkloadLine[]}
        isPublicView
        existingSlug={data.slug}
      />
    </main>
  );
}
