import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { allowedOrigins } from "@/lib/config";
import { notifyLead } from "@/lib/email";
import { checkRateLimit, insertLead } from "@/lib/store";
import { leadInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

function corsHeaders(origin: string | null) {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
    "Cache-Control": "no-store",
  });
  if (origin && allowedOrigins().includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return headers;
}

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function hashKey(value: string) {
  const salt = process.env.RATE_LIMIT_SALT || process.env.SESSION_SECRET || "inquiry-leads";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex");
}

export async function OPTIONS(request: Request) {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);
  if (origin && !allowedOrigins().includes(origin)) {
    return new NextResponse(null, { status: 403, headers });
  }
  return new NextResponse(null, { status: 204, headers });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);

  if (!origin || !allowedOrigins().includes(origin)) {
    return NextResponse.json({ ok: false, message: "Origin is not allowed." }, { status: 403, headers });
  }

  const length = Number(request.headers.get("content-length") || 0);
  if (length > 20_000) {
    return NextResponse.json({ ok: false, message: "Request is too large." }, { status: 413, headers });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400, headers });
  }

  const parsed = leadInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message || "Please check the form." },
      { status: 400, headers },
    );
  }

  if (parsed.data.company.trim()) {
    return NextResponse.json({ ok: true }, { status: 200, headers });
  }

  try {
    const allowed = await checkRateLimit(`ingest:${hashKey(clientIp(request))}`, 5, 10 * 60);
    if (!allowed) {
      return NextResponse.json(
        { ok: false, message: "Too many requests. Please try again later." },
        { status: 429, headers },
      );
    }

    const lead = await insertLead(parsed.data);
    try {
      await notifyLead(lead);
    } catch {
      // The submission is already stored. Delivery problems are recorded by the notifier when possible.
    }
    return NextResponse.json({ ok: true }, { status: 201, headers });
  } catch {
    return NextResponse.json(
      { ok: false, message: "The form could not be sent. Please try again or email us directly." },
      { status: 500, headers },
    );
  }
}
