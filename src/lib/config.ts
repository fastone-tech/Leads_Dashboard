import "server-only";

export function isLocalStore() {
  if (process.env.LEADS_DATA_STORE === "local") {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_STORE_IN_PRODUCTION !== "true") {
      return false;
    }
    return true;
  }
  return false;
}

export function supabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function allowedOrigins() {
  const raw =
    process.env.ALLOWED_ORIGINS ||
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:5175,http://127.0.0.1:5175,https://fogm.com,https://www.fogm.com,https://fogm.ae,https://www.fogm.ae";
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

export type SmtpSite = "fogm.ae" | "fogm.com";

export function smtpCredentials(site: SmtpSite) {
  if (site === "fogm.com") {
    return {
      user: (process.env.SMTP_USER_COM || process.env.SMTP_USER || "").trim(),
      pass: (process.env.SMTP_APP_PASSWORD_COM || process.env.SMTP_APP_PASSWORD || "").replace(/\s+/g, ""),
    };
  }
  return {
    user: (process.env.SMTP_USER_AE || process.env.SMTP_USER || "").trim(),
    pass: (process.env.SMTP_APP_PASSWORD_AE || process.env.SMTP_APP_PASSWORD || "").replace(/\s+/g, ""),
  };
}

export function smtpConfigured(site: SmtpSite) {
  const credentials = smtpCredentials(site);
  return Boolean(credentials.user && credentials.pass);
}

export function telegramBotToken() {
  return (process.env.TELEGRAM_BOT_TOKEN || "").trim();
}

export function telegramConfigured() {
  return Boolean(telegramBotToken());
}
