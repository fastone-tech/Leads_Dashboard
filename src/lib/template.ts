import type { Lead } from "./types";

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function stripHeaderBreaks(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function renderTemplate(template: string, lead: Lead, html: boolean) {
  const values: Record<string, string> = {
    firstName: lead.firstName,
    lastName: lead.lastName,
    email: lead.email,
    phone: lead.phone,
    country: lead.country,
    accountType: lead.accountType,
    platform: lead.platform,
    notes: lead.notes || "—",
    submittedAt: new Date(lead.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dubai" }),
    status: lead.status,
    source: lead.source,
  };

  return template.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (_, key: string) => {
    const value = values[key] ?? "";
    return html ? escapeHtml(value) : stripHeaderBreaks(value);
  });
}
