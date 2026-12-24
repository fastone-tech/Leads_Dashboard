import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { rejectCrossOrigin } from "@/lib/request-security";
import { saveFogmComTelegramTemplate } from "@/lib/store";
import { telegramTemplateSchema } from "@/lib/validation";

export async function PUT(request: Request) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });

  const parsed = telegramTemplateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message || "Check the Telegram message." },
      { status: 400 },
    );
  }

  await saveFogmComTelegramTemplate(parsed.data.body, parsed.data.callbackBody);
  return NextResponse.json({ ok: true });
}
