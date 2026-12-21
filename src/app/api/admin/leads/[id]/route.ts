import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { rejectCrossOrigin } from "@/lib/request-security";
import { deleteLead, updateLeadStatus } from "@/lib/store";
import { statusSchema } from "@/lib/validation";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });

  const { id } = await context.params;
  if (!UUID.test(id)) {
    return NextResponse.json({ ok: false, message: "Lead not found." }, { status: 404 });
  }

  const parsed = statusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Choose a valid status." }, { status: 400 });
  }

  const lead = await updateLeadStatus(id, parsed.data.status);
  if (!lead) return NextResponse.json({ ok: false, message: "Lead not found." }, { status: 404 });
  return NextResponse.json({ ok: true, lead });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });

  const { id } = await context.params;
  if (!UUID.test(id)) {
    return NextResponse.json({ ok: false, message: "Lead not found." }, { status: 404 });
  }

  try {
    const lead = await deleteLead(id);
    if (!lead) return NextResponse.json({ ok: false, message: "Lead not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The lead could not be deleted.";
    const status = message === "Only closed leads can be deleted." ? 400 : 500;
    return NextResponse.json({ ok: false, message }, { status });
  }
}
