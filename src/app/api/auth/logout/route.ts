import { NextResponse } from "next/server";
import { LOCAL_SESSION_COOKIE } from "@/lib/auth";
import { isLocalStore, supabaseConfigured } from "@/lib/config";
import { rejectCrossOrigin } from "@/lib/request-security";
import { createUserClient } from "@/lib/supabase";

export async function POST(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const response = NextResponse.json({ ok: true });
  response.cookies.set(LOCAL_SESSION_COOKIE, "", { path: "/", maxAge: 0 });

  if (!isLocalStore() && supabaseConfigured()) {
    const supabase = await createUserClient();
    await supabase.auth.signOut();
  }

  return response;
}
