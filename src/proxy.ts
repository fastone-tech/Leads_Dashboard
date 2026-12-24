import { createServerClient } from "@supabase/ssr";
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

function validLocalSession(token: string | undefined) {
  const secret = process.env.SESSION_SECRET;
  if (!token || !secret || secret.length < 32) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number };
    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

function localStoreEnabled() {
  if (process.env.LEADS_DATA_STORE !== "local") return false;
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_STORE_IN_PRODUCTION !== "true") {
    return false;
  }
  return true;
}

const PUBLIC_PATHS = [
  "/login",
  "/api/leads",
  "/api/callback",
  "/api/fogm-com/contact",
  "/api/fogm-com/callback",
  "/api/auth/login",
];

function withSecurityHeaders(response: NextResponse) {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  if (localStoreEnabled()) {
    const hasSession = validLocalSession(request.cookies.get("inquiry_admin_session")?.value);
    if (!isPublic && !hasSession && pathname.startsWith("/api/")) {
      return withSecurityHeaders(NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 }));
    }
    if (!isPublic && !hasSession && !pathname.startsWith("/_next")) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      return withSecurityHeaders(NextResponse.redirect(url));
    }
    if (pathname === "/login" && hasSession) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      return withSecurityHeaders(NextResponse.redirect(url));
    }
    return withSecurityHeaders(NextResponse.next());
  }

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
            });
          });
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!isPublic && !user && pathname.startsWith("/api/")) {
      return withSecurityHeaders(NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 }));
    }
    if (!isPublic && !user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      return withSecurityHeaders(NextResponse.redirect(loginUrl));
    }
  } else if (!isPublic && pathname.startsWith("/api/")) {
    return withSecurityHeaders(NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 }));
  } else if (!isPublic) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    return withSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  return withSecurityHeaders(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
