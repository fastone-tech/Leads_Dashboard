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
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,https://fogm.com,https://www.fogm.com";
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

export function smtpConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_APP_PASSWORD);
}
