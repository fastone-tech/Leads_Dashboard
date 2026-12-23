import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { rejectCrossOrigin } from "@/lib/request-security";
import { saveFogmComTemplate } from "@/lib/store";
import { templateSchema } from "@/lib/validation";

export async function PUT(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });

  const parsed = templateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message || "Check the email template." },
      { status: 400 },
    );
  }

  await saveFogmComTemplate({ subject: parsed.data.subject, bodyHtml: parsed.data.bodyHtml }, parsed.data.kind);
  return NextResponse.json({ ok: true });
}
