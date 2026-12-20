import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getResendClient, getSupabaseAdmin } from "@/lib/server-clients";

export const runtime = "nodejs";

const LeadSchema = z.object({
  slug: z.string().min(4).max(32).nullable().optional(),
  email: z.string().email().max(200),
  companyName: z.string().max(120).optional(),
  role: z.string().max(120).optional(),
  spendBand: z.string().max(60).optional(),
  leadType: z.enum(["report_save", "price_alert", "meterline_call"]),
});

export async function POST(req: NextRequest) {
  const supabase = getSupabaseAdmin();
  const resend = getResendClient();
  const body = await req.json().catch(() => null);
  const parsed = LeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  }

  // Per-IP rate limit (5 leads / hour)
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = crypto.createHash("sha256").update(ip).digest("hex").slice(0, 24);
  const windowStart = new Date();
  windowStart.setMinutes(0, 0, 0);

  const { data: rl } = await supabase
    .from("rate_limits")
    .select("request_count")
    .eq("ip_hash", ipHash)
    .eq("endpoint", "leads")
    .eq("window_start", windowStart.toISOString())
    .maybeSingle();

  if (rl && rl.request_count >= 5) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429 },
    );
  }

  await supabase.from("rate_limits").upsert(
    {
      ip_hash: ipHash,
      endpoint: "leads",
      window_start: windowStart.toISOString(),
      request_count: (rl?.request_count ?? 0) + 1,
    },
    { onConflict: "ip_hash,endpoint,window_start" },
  );

  let reportId: string | null = null;
  if (parsed.data.slug) {
    const { data: rep } = await supabase
      .from("reports")
      .select("id")
      .eq("slug", parsed.data.slug)
      .maybeSingle();
    reportId = rep?.id ?? null;
  }

  await supabase.from("leads").insert({
    report_id: reportId,
    email: parsed.data.email,
    company_name: parsed.data.companyName || null,
    role: parsed.data.role || null,
    spend_band: parsed.data.spendBand || null,
    lead_type: parsed.data.leadType,
  });

  const reportUrl = parsed.data.slug
    ? `${process.env.NEXT_PUBLIC_APP_URL}/r/${parsed.data.slug}`
    : process.env.NEXT_PUBLIC_APP_URL;

  if (resend && process.env.RESEND_FROM_EMAIL) {
    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: parsed.data.email,
      subject: "Your TokenTrim LLM Cost Report",
      html: `<p>Your TokenTrim LLM cost breakdown is ready.</p>
             <p><a href="${reportUrl}">View your saved report</a></p>
             <p style="color:#64748b;font-size:12px;">Built for Meterline. Your email and company name are never shown on the public link.</p>`,
    });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
