import "server-only";
import { telegramBotToken } from "./config";
import type { FogmComInquiry, Lead } from "./types";

function line(label: string, value: string) {
  const trimmed = value.trim();
  return trimmed ? `${label}: ${trimmed}` : "";
}

export function telegramLeadMessage(lead: Lead) {
  return [
    "New FOGM account request",
    line("Name", `${lead.firstName} ${lead.lastName}`),
    line("Email", lead.email),
    line("Phone", lead.phone),
    line("Country", lead.country),
    line("Account type", lead.accountType),
    line("Platform", lead.platform),
    line("Notes", lead.notes),
    line("Source", lead.source),
  ]
    .filter(Boolean)
    .join("\n");
}

export function telegramInquiryMessage(inquiry: FogmComInquiry) {
  const formLabel = inquiry.formType === "callback" ? "Call back" : "Contact";
  return [
    `New FOGM.COM ${formLabel.toLowerCase()} inquiry`,
    line("Name", inquiry.name),
    line("Email", inquiry.email),
    line("Phone", inquiry.phone),
    line("Country", inquiry.country),
    line("Topic", inquiry.topic),
    line("Message", inquiry.message),
    line("Source", inquiry.source),
  ]
    .filter(Boolean)
    .join("\n");
}

export async function sendTelegramMessage(chatId: string, text: string) {
  const token = telegramBotToken();
  if (!token) {
    throw new Error("Telegram bot token is not configured.");
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(10000),
  });

  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; description?: string }
    | null;

  if (!response.ok || !payload?.ok) {
    throw new Error(payload?.description || "Telegram delivery failed.");
  }
}
