import type { FogmComInquiry, Lead } from "./types";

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

function isFogmComInquiry(value: Lead | FogmComInquiry): value is FogmComInquiry {
  return "formType" in value;
}

export function isAeCallbackLead(lead: Lead) {
  return lead.platform === "Call back" || /call back/i.test(lead.source);
}

export function templateValues(source: Lead | FogmComInquiry): Record<string, string> {
  if (isFogmComInquiry(source)) {
    const [firstName, ...rest] = source.name.trim().split(/\s+/);
    return {
      name: source.name,
      firstName: firstName || source.name,
      lastName: rest.join(" "),
      email: source.email || "—",
      phone: source.phone || "—",
      country: source.country || "—",
      topic: source.topic || "—",
      message: source.message || "—",
      formType: source.formType === "callback" ? "Call back" : "Contact",
      form: source.formType === "callback" ? "Call back form" : "Contact form",
      site: "fogm.com",
      notes: source.message || "—",
      submittedAt: new Date(source.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dubai" }),
      status: source.status,
      source: source.source,
    };
  }

  const callBack = isAeCallbackLead(source);
  return {
    firstName: source.firstName,
    lastName: source.lastName,
    email: source.email,
    phone: source.phone,
    country: source.country,
    accountType: source.accountType,
    platform: source.platform,
    form: callBack ? "Call back form" : "Open an Account form",
    site: "fogm.ae",
    notes: source.notes || "—",
    submittedAt: new Date(source.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dubai" }),
    status: source.status,
    source: source.source,
  };
}

export function renderTemplate(template: string, source: Lead | FogmComInquiry, html: boolean) {
  const values = templateValues(source);

  return template.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (_, key: string) => {
    const value = values[key] ?? "";
    return html ? escapeHtml(value) : stripHeaderBreaks(value);
  });
}

export function renderPlainTemplate(template: string, source: Lead | FogmComInquiry) {
  const values = templateValues(source);

  return template.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (_, key: string) => values[key] ?? "").trim();
}
