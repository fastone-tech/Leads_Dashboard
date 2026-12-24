import { NextResponse } from "next/server";
import { notifyFogmComInquiry } from "@/lib/email";
import {
  enforceIngestRateLimit,
  enforceOneSubmissionPerIp,
  handlePublicOptions,
  readPublicJson,
  rejectDisallowedOrigin,
  rejectInvalidCaptcha,
} from "@/lib/public-ingest";
import { insertFogmComCallback } from "@/lib/store";
import { fogmComCallbackSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function OPTIONS(request: Request) {
  return handlePublicOptions(request);
}

export async function POST(request: Request) {
  const access = rejectDisallowedOrigin(request);
  if (access.response) return access.response;
  const { headers } = access;

  const payload = await readPublicJson(request, headers);
  if (payload.response) return payload.response;

  const parsed = fogmComCallbackSchema.safeParse(payload.body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message || "Please check the form." },
      { status: 400, headers },
    );
  }

  if (parsed.data.company.trim()) {
    return NextResponse.json({ ok: true }, { status: 200, headers });
  }

  try {
    const captchaRejected = await rejectInvalidCaptcha(request, parsed.data.captchaToken, headers);
    if (captchaRejected) return captchaRejected;

    const limited = await enforceIngestRateLimit(request, "ingest-com-callback", headers);
    if (limited) return limited;

    const alreadySubmitted = await enforceOneSubmissionPerIp(request, "ingest-com-callback", headers);
    if (alreadySubmitted) return alreadySubmitted;

    const inquiry = await insertFogmComCallback(parsed.data);
    try {
      await notifyFogmComInquiry(inquiry);
    } catch {
      // The submission is already stored. Delivery problems are recorded by the notifier when possible.
    }
    return NextResponse.json({ ok: true }, { status: 201, headers });
  } catch {
    return NextResponse.json(
      { ok: false, message: "The form could not be sent. Please try again or email us directly." },
      { status: 500, headers },
    );
  }
}
