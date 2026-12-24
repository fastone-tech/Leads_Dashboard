import "server-only";
import { telegramBotToken } from "./config";
import { renderPlainTemplate } from "./template";
import {
  DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE,
  DEFAULT_TELEGRAM_TEMPLATE,
  type FogmComInquiry,
  type Lead,
} from "./types";

export function telegramLeadMessage(lead: Lead, template = DEFAULT_TELEGRAM_TEMPLATE.body) {
  return renderPlainTemplate(template.trim() || DEFAULT_TELEGRAM_TEMPLATE.body, lead);
}

export function telegramInquiryMessage(inquiry: FogmComInquiry, template = DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE.body) {
  return renderPlainTemplate(template.trim() || DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE.body, inquiry);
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
