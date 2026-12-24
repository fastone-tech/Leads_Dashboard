import "server-only";
import { clientIp } from "./request-security";

const TEST_SECRET = "1x0000000000000000000000000000000AA";

function turnstileSecret() {
  if (process.env.TURNSTILE_SECRET_KEY) return process.env.TURNSTILE_SECRET_KEY;
  if (process.env.NODE_ENV !== "production") return TEST_SECRET;
  return "";
}

export async function verifyTurnstile(token: string, request: Request) {
  const secret = turnstileSecret();
  const response = token.trim();
  if (!secret || !response) return false;

  try {
    const body = new URLSearchParams({
      secret,
      response,
      remoteip: clientIp(request),
    });
    const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    const data = (await result.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}
