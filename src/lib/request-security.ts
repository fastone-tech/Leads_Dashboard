import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { checkRateLimit } from "./store";

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function rejectCrossOrigin(request: Request) {
  if (sameOrigin(request)) return null;
  return NextResponse.json({ ok: false, message: "Request origin was rejected." }, { status: 403 });
}

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

export async function limitLogin(request: Request) {
  const salt = process.env.RATE_LIMIT_SALT || process.env.SESSION_SECRET || "inquiry-leads";
  const key = createHash("sha256").update(`${salt}:login:${clientIp(request)}`).digest("hex");
  return checkRateLimit(`login:${key}`, 8, 15 * 60);
}
