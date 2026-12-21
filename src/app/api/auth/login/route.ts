import { NextResponse } from "next/server";
import {
  LOCAL_SESSION_COOKIE,
  cookieOptions,
  createLocalSession,
  safeEqual,
} from "@/lib/auth";
import { isLocalStore, supabaseConfigured } from "@/lib/config";
import { limitLogin, rejectCrossOrigin } from "@/lib/request-security";
import { createUserClient, createServiceClient } from "@/lib/supabase";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Enter your email and password." }, { status: 400 });
  }

  try {
    const allowed = await limitLogin(request);
    if (!allowed) {
      return NextResponse.json(
        { ok: false, message: "Too many login attempts. Please try again later." },
        { status: 429 },
      );
    }
  } catch {
    return NextResponse.json({ ok: false, message: "Login is unavailable." }, { status: 503 });
  }

  if (isLocalStore()) {
    const expectedEmail = (process.env.LOCAL_ADMIN_EMAIL || "").trim().toLowerCase();
    const expectedPassword = process.env.LOCAL_ADMIN_PASSWORD || "";
    const email = parsed.data.email.toLowerCase();
    if (
      !expectedEmail ||
      !expectedPassword ||
      !safeEqual(email, expectedEmail) ||
      !safeEqual(parsed.data.password, expectedPassword)
    ) {
      return NextResponse.json({ ok: false, message: "Email or password is incorrect." }, { status: 401 });
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(LOCAL_SESSION_COOKIE, createLocalSession(email), cookieOptions);
    return response;
  }

  if (!supabaseConfigured()) {
    return NextResponse.json({ ok: false, message: "Login is not configured." }, { status: 503 });
  }

  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return NextResponse.json({ ok: false, message: "Email or password is incorrect." }, { status: 401 });
  }

  const service = createServiceClient();
  const { data: profile } = await service
    .from("inquiry_admin_profiles")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (!profile) {
    await supabase.auth.signOut();
    return NextResponse.json({ ok: false, message: "This account is not an administrator." }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
