import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { rejectCrossOrigin } from "@/lib/request-security";
import { updateFogmComInquiryStatus } from "@/lib/store";
import { statusSchema } from "@/lib/validation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });

  const { id } = await context.params;
  if (!UUID.test(id)) {
    return NextResponse.json({ ok: false, message: "Inquiry not found." }, { status: 404 });
  }

  const parsed = statusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Choose a valid status." }, { status: 400 });
  }

  const inquiry = await updateFogmComInquiryStatus(id, parsed.data.status);
  if (!inquiry) return NextResponse.json({ ok: false, message: "Inquiry not found." }, { status: 404 });
  return NextResponse.json({ ok: true, inquiry });
}
