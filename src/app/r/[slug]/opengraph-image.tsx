import { ImageResponse } from "next/og";
import { getSupabaseAdmin } from "@/lib/server-clients";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("reports")
    .select("current_monthly_spend, annual_self_serve_savings")
    .eq("slug", slug)
    .maybeSingle();

  const annual = data
    ? `$${Math.round(Number(data.annual_self_serve_savings)).toLocaleString()}`
    : "$0";
  const current = data
    ? `$${Math.round(Number(data.current_monthly_spend)).toLocaleString()}/mo`
    : "LLM Workload";

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#ffffff",
          padding: "64px",
        }}
      >
        <div style={{ fontSize: 28, color: "#34d399", fontWeight: 700 }}>
          TokenTrim by Meterline
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 32, color: "#cbd5e1" }}>
            Potential annual LLM API savings
          </div>
          <div style={{ fontSize: 96, fontWeight: 800, color: "#10b981" }}>
            {annual}/yr
          </div>
          <div style={{ fontSize: 28, color: "#94a3b8" }}>
            Current spend: {current} • Model mix + Caching + Batch
          </div>
        </div>
        <div style={{ fontSize: 22, color: "#64748b" }}>
          Free deterministic LLM cost audit — no login required
        </div>
      </div>
    ),
    { ...size },
  );
}
