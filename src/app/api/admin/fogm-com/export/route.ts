import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { EXPORT_FORMATS, exportFogmComInquiries, type ExportFormat } from "@/lib/export-fogm-com";
import { listFogmComInquiries } from "@/lib/store";

export async function GET(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });

  const format = new URL(request.url).searchParams.get("format") || "csv";
  if (!EXPORT_FORMATS.includes(format as ExportFormat)) {
    return NextResponse.json({ ok: false, message: "Choose CSV, JSON, or Excel." }, { status: 400 });
  }

  const file = exportFogmComInquiries(await listFogmComInquiries(), format as ExportFormat);
  return new NextResponse(file.body, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename="${file.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
