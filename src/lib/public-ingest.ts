import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { verifyTurnstile } from "@/lib/captcha";
import { allowedOrigins } from "@/lib/config";
import { clientIp } from "@/lib/request-security";
import { checkRateLimit } from "@/lib/store";

export function corsHeaders(origin: string | null) {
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

export function rejectDisallowedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);
  if (!origin || !allowedOrigins().includes(origin)) {
    return {
      origin,
      headers,
      response: NextResponse.json({ ok: false, message: "Origin is not allowed." }, { status: 403, headers }),
    };
  }
  return { origin, headers, response: null };
}

export function handlePublicOptions(request: Request) {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);
  if (origin && !allowedOrigins().includes(origin)) {
    return new NextResponse(null, { status: 403, headers });
  }
  return new NextResponse(null, { status: 204, headers });
}

export function hashRateKey(value: string) {
  const salt = process.env.RATE_LIMIT_SALT || process.env.SESSION_SECRET || "inquiry-leads";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex");
}

export async function readPublicJson(request: Request, headers: Headers) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 20_000) {
    return {
      body: null,
      response: NextResponse.json({ ok: false, message: "Request is too large." }, { status: 413, headers }),
    };
  }

  try {
    return { body: await request.json(), response: null };
  } catch {
    return {
      body: null,
      response: NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400, headers }),
    };
  }
}

export async function rejectInvalidCaptcha(request: Request, token: string, headers: Headers) {
  const valid = await verifyTurnstile(token, request);
  if (valid) return null;
  return NextResponse.json(
    { ok: false, message: "Please complete the captcha and try again." },
    { status: 400, headers },
  );
}

export async function enforceIngestRateLimit(request: Request, bucket: string, headers: Headers) {
  const allowed = await checkRateLimit(`${bucket}:${hashRateKey(clientIp(request))}`, 2, 10 * 60);
  if (allowed) return null;
  return NextResponse.json(
    { ok: false, message: "Too many requests. Please try again later." },
    { status: 429, headers },
  );
}

export async function enforceOneSubmissionPerIp(request: Request, bucket: string, headers: Headers) {
  const allowed = await checkRateLimit(`once:${bucket}:${hashRateKey(clientIp(request))}`, 1, 24 * 60 * 60);
  if (allowed) return null;
  return NextResponse.json(
    {
      ok: false,
      message: "This form was already submitted from your network. Please try again tomorrow or email us directly.",
    },
    { status: 429, headers },
  );
}
