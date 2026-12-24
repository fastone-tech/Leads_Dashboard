import "server-only";
import { isLocalStore, supabaseConfigured } from "./config";
import { createServiceClient, createUserClient } from "./supabase";
import * as local from "./local-store";
import {
  DEFAULT_CONFIRMATION_TEMPLATE,
  DEFAULT_FOGM_COM_CONFIRMATION_TEMPLATE,
  DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE,
  DEFAULT_FOGM_COM_TEMPLATE,
  DEFAULT_SETTINGS,
  DEFAULT_TELEGRAM_TEMPLATE,
  DEFAULT_TEMPLATE,
  LEGACY_DEFAULT_BODY,
  normalizeSettings,
  type FogmComInquiry,
  type Lead,
  type LeadStatus,
  type NotificationLog,
  type NotificationSettings,
  type NotificationTemplate,
  type TelegramTemplate,
  type TemplateKind,
} from "./types";
import type { AeCallbackInput, FogmComCallbackInput, FogmComContactInput, LeadInput } from "./validation";

type LeadRow = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  country: string;
  account_type: string;
  platform: string;
  notes: string;
  consent: boolean;
  source: string;
  status: LeadStatus;
  created_at: string;
  updated_at: string;
};

function mapLead(row: LeadRow): Lead {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    country: row.country,
    accountType: row.account_type,
    platform: row.platform,
    notes: row.notes,
    consent: row.consent,
    source: row.source,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

type FogmComRow = {
  id: string;
  form_type: FogmComInquiry["formType"];
  name: string;
  email: string;
  phone: string;
  country: string;
  topic: string;
  message: string;
  source: string;
  status: LeadStatus;
  created_at: string;
  updated_at: string;
};

function mapFogmComInquiry(row: FogmComRow): FogmComInquiry {
  return {
    id: row.id,
    formType: row.form_type,
    name: row.name,
    email: row.email,
    phone: row.phone,
    country: row.country,
    topic: row.topic,
    message: row.message,
    source: row.source,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertStorage() {
  if (!isLocalStore() && !supabaseConfigured()) {
    throw new Error("Lead storage is not configured. Set Supabase credentials or LEADS_DATA_STORE=local for development.");
  }
}

function localEnabled() {
  assertStorage();
  return isLocalStore();
}

function splitCallbackName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: (parts[0] || name).slice(0, 80),
    lastName: (parts.slice(1).join(" ") || "—").slice(0, 80),
  };
}

export async function insertLead(input: LeadInput): Promise<Lead> {
  if (localEnabled()) return local.localInsertLead(input);
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("inquiry_leads")
    .insert({
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      phone: input.phone,
      country: input.country,
      account_type: input.accountType,
      platform: input.platform,
      notes: input.notes === "—" ? "" : input.notes,
      consent: input.consent,
      source: input.source,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return mapLead(data as LeadRow);
}

export async function insertAeCallback(input: AeCallbackInput): Promise<Lead> {
  const names = splitCallbackName(input.name);
  const leadInput: LeadInput = {
    firstName: names.firstName,
    lastName: names.lastName,
    email: "",
    phone: input.phone,
    country: input.country,
    accountType: input.topic,
    platform: "Call back",
    notes: input.message || "Call back requested.",
    consent: true,
    company: input.company,
    captchaToken: input.captchaToken,
    source: "fogm.ae — Call back form",
  };
  return insertLead(leadInput);
}

export async function listLeads(): Promise<Lead[]> {
  if (localEnabled()) return local.localListLeads();
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("inquiry_leads")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return (data as LeadRow[]).map(mapLead);
}

export async function getLead(id: string): Promise<Lead | null> {
  if (localEnabled()) return local.localGetLead(id);
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("inquiry_leads").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapLead(data as LeadRow) : null;
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<Lead | null> {
  if (localEnabled()) return local.localUpdateLeadStatus(id, status);
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("inquiry_leads")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapLead(data as LeadRow) : null;
}

export async function insertFogmComContact(input: FogmComContactInput): Promise<FogmComInquiry> {
  if (localEnabled()) return local.localInsertFogmComContact(input);
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("fogm_com_inquiries")
    .insert({
      form_type: "contact",
      name: input.name,
      email: input.email,
      phone: input.phone,
      country: input.country,
      topic: input.topic,
      message: input.message,
      source: "fogm.com — Contact form",
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return mapFogmComInquiry(data as FogmComRow);
}

export async function insertFogmComCallback(input: FogmComCallbackInput): Promise<FogmComInquiry> {
  if (localEnabled()) return local.localInsertFogmComCallback(input);
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("fogm_com_inquiries")
    .insert({
      form_type: "callback",
      name: input.name,
      email: "",
      phone: input.phone,
      country: input.country,
      topic: input.topic,
      message: input.message || "Call back requested.",
      source: "fogm.com — Call back form",
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return mapFogmComInquiry(data as FogmComRow);
}

export async function listFogmComInquiries(): Promise<FogmComInquiry[]> {
  if (localEnabled()) return local.localListFogmComInquiries();
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("fogm_com_inquiries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return (data as FogmComRow[]).map(mapFogmComInquiry);
}

export async function getFogmComInquiry(id: string): Promise<FogmComInquiry | null> {
  if (localEnabled()) return local.localGetFogmComInquiry(id);
  const supabase = await createUserClient();
  const { data, error } = await supabase.from("fogm_com_inquiries").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapFogmComInquiry(data as FogmComRow) : null;
}

export async function updateFogmComInquiryStatus(id: string, status: LeadStatus): Promise<FogmComInquiry | null> {
  if (localEnabled()) return local.localUpdateFogmComInquiryStatus(id, status);
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("fogm_com_inquiries")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapFogmComInquiry(data as FogmComRow) : null;
}

export async function getSettings(): Promise<NotificationSettings> {
  if (localEnabled()) return local.localGetSettings();
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("inquiry_notification_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return DEFAULT_SETTINGS;
  return normalizeSettings({
    emailEnabled: data.email_enabled,
    telegramEnabled: data.telegram_enabled,
    telegramChatId: data.telegram_chat_id,
    telegramPrimaryEnabled: data.telegram_primary_enabled,
    telegramCallbackEnabled: data.telegram_callback_enabled,
    smsEnabled: data.sms_enabled,
    smsNumber: data.sms_number,
    whatsappEnabled: data.whatsapp_enabled,
    whatsappNumber: data.whatsapp_number,
    addedMethods: data.added_methods,
    recipients: data.recipients,
    fromName: data.from_name,
    fromEmail: data.from_email,
    updatedAt: data.updated_at,
  });
}

export async function getFogmComSettings(): Promise<NotificationSettings> {
  if (localEnabled()) return local.localGetFogmComSettings();
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("fogm_com_notification_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return DEFAULT_SETTINGS;
  return normalizeSettings({
    emailEnabled: data.email_enabled,
    telegramEnabled: data.telegram_enabled,
    telegramChatId: data.telegram_chat_id,
    telegramPrimaryEnabled: data.telegram_primary_enabled,
    telegramCallbackEnabled: data.telegram_callback_enabled,
    smsEnabled: data.sms_enabled,
    smsNumber: data.sms_number,
    whatsappEnabled: data.whatsapp_enabled,
    whatsappNumber: data.whatsapp_number,
    addedMethods: data.added_methods,
    recipients: data.recipients,
    fromName: data.from_name,
    fromEmail: data.from_email,
    updatedAt: data.updated_at,
  });
}

export async function saveSettings(settings: Omit<NotificationSettings, "updatedAt">) {
  if (localEnabled()) return local.localSaveSettings(settings);
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("inquiry_notification_settings")
    .update({
      email_enabled: settings.emailEnabled,
      telegram_enabled: settings.telegramEnabled,
      telegram_chat_id: settings.telegramChatId,
      telegram_primary_enabled: settings.telegramPrimaryEnabled,
      telegram_callback_enabled: settings.telegramCallbackEnabled,
      sms_enabled: settings.smsEnabled,
      sms_number: settings.smsNumber,
      whatsapp_enabled: settings.whatsappEnabled,
      whatsapp_number: settings.whatsappNumber,
      added_methods: settings.addedMethods,
      recipients: settings.recipients,
      from_name: settings.fromName,
      from_email: settings.fromEmail,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select("*")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Settings could not be saved.");
  return settings;
}

export async function saveFogmComSettings(settings: Omit<NotificationSettings, "updatedAt">) {
  if (localEnabled()) return local.localSaveFogmComSettings(settings);
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("fogm_com_notification_settings")
    .upsert({
      id: 1,
      email_enabled: settings.emailEnabled,
      telegram_enabled: settings.telegramEnabled,
      telegram_chat_id: settings.telegramChatId,
      telegram_primary_enabled: settings.telegramPrimaryEnabled,
      telegram_callback_enabled: settings.telegramCallbackEnabled,
      sms_enabled: settings.smsEnabled,
      sms_number: settings.smsNumber,
      whatsapp_enabled: settings.whatsappEnabled,
      whatsapp_number: settings.whatsappNumber,
      added_methods: settings.addedMethods,
      recipients: settings.recipients,
      from_name: settings.fromName,
      from_email: settings.fromEmail,
      updated_at: new Date().toISOString(),
    })
    .select("*")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Settings could not be saved.");
  return settings;
}

function withSiteTemplate(template: NotificationTemplate): NotificationTemplate {
  if (template.bodyHtml.trim() !== LEGACY_DEFAULT_BODY.trim()) return template;
  return { ...template, bodyHtml: DEFAULT_TEMPLATE.bodyHtml };
}

export async function getTemplate(): Promise<NotificationTemplate> {
  if (localEnabled()) return withSiteTemplate(await local.localGetTemplate());
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("inquiry_notification_templates")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return DEFAULT_TEMPLATE;
  return withSiteTemplate({
    subject: data.subject,
    bodyHtml: data.body_html,
    updatedAt: data.updated_at,
  });
}

export async function getConfirmationTemplate(): Promise<NotificationTemplate> {
  if (localEnabled()) return local.localGetConfirmationTemplate();
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("inquiry_notification_templates")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.confirmation_subject || !data?.confirmation_body_html) return DEFAULT_CONFIRMATION_TEMPLATE;
  return {
    subject: data.confirmation_subject,
    bodyHtml: data.confirmation_body_html,
    updatedAt: data.updated_at,
  };
}

export async function saveTemplate(
  template: Pick<NotificationTemplate, "subject" | "bodyHtml">,
  kind: TemplateKind = "team",
) {
  if (localEnabled()) {
    return kind === "confirmation"
      ? local.localSaveConfirmationTemplate(template)
      : local.localSaveTemplate(template);
  }
  const supabase = await createUserClient();
  const patch =
    kind === "confirmation"
      ? {
          confirmation_subject: template.subject,
          confirmation_body_html: template.bodyHtml,
          updated_at: new Date().toISOString(),
        }
      : {
          subject: template.subject,
          body_html: template.bodyHtml,
          updated_at: new Date().toISOString(),
        };
  const { data, error } = await supabase
    .from("inquiry_notification_templates")
    .update(patch)
    .eq("id", 1)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Template could not be saved.");
  return template;
}

export async function getFogmComTemplate(): Promise<NotificationTemplate> {
  if (localEnabled()) return local.localGetFogmComTemplate();
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("fogm_com_notification_templates")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return DEFAULT_FOGM_COM_TEMPLATE;
  return {
    subject: data.subject,
    bodyHtml: data.body_html,
    updatedAt: data.updated_at,
  };
}

export async function getFogmComConfirmationTemplate(): Promise<NotificationTemplate> {
  if (localEnabled()) return local.localGetFogmComConfirmationTemplate();
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("fogm_com_notification_templates")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.confirmation_subject || !data?.confirmation_body_html) return DEFAULT_FOGM_COM_CONFIRMATION_TEMPLATE;
  return {
    subject: data.confirmation_subject,
    bodyHtml: data.confirmation_body_html,
    updatedAt: data.updated_at,
  };
}

export async function saveFogmComTemplate(
  template: Pick<NotificationTemplate, "subject" | "bodyHtml">,
  kind: TemplateKind = "team",
) {
  if (localEnabled()) {
    return kind === "confirmation"
      ? local.localSaveFogmComConfirmationTemplate(template)
      : local.localSaveFogmComTemplate(template);
  }
  const supabase = await createUserClient();
  const [team, confirmation] = await Promise.all([getFogmComTemplate(), getFogmComConfirmationTemplate()]);
  const { data, error } = await supabase
    .from("fogm_com_notification_templates")
    .upsert({
      id: 1,
      subject: kind === "team" ? template.subject : team.subject,
      body_html: kind === "team" ? template.bodyHtml : team.bodyHtml,
      confirmation_subject: kind === "confirmation" ? template.subject : confirmation.subject,
      confirmation_body_html: kind === "confirmation" ? template.bodyHtml : confirmation.bodyHtml,
      updated_at: new Date().toISOString(),
    })
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Template could not be saved.");
  return template;
}

function withTelegramTemplate(
  body: string | null | undefined,
  callbackBody: string | null | undefined,
  updatedAt: string | null | undefined,
  fallback: TelegramTemplate,
): TelegramTemplate {
  return {
    body: body?.trim() || fallback.body,
    callbackBody: callbackBody?.trim() || fallback.callbackBody,
    updatedAt: updatedAt || fallback.updatedAt,
  };
}

export async function getTelegramTemplate(): Promise<TelegramTemplate> {
  if (localEnabled()) return local.localGetTelegramTemplate();
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("inquiry_notification_templates")
    .select("telegram_body, telegram_callback_body, updated_at")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return withTelegramTemplate(data?.telegram_body, data?.telegram_callback_body, data?.updated_at, DEFAULT_TELEGRAM_TEMPLATE);
}

export async function saveTelegramTemplate(body: string, callbackBody: string) {
  if (localEnabled()) return local.localSaveTelegramTemplate(body, callbackBody);
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("inquiry_notification_templates")
    .update({ telegram_body: body, telegram_callback_body: callbackBody, updated_at: new Date().toISOString() })
    .eq("id", 1)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Telegram template could not be saved.");
  return { body, callbackBody, updatedAt: new Date().toISOString() };
}

export async function getFogmComTelegramTemplate(): Promise<TelegramTemplate> {
  if (localEnabled()) return local.localGetFogmComTelegramTemplate();
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("fogm_com_notification_templates")
    .select("telegram_body, telegram_callback_body, updated_at")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return withTelegramTemplate(
    data?.telegram_body,
    data?.telegram_callback_body,
    data?.updated_at,
    DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE,
  );
}

export async function saveFogmComTelegramTemplate(body: string, callbackBody: string) {
  if (localEnabled()) return local.localSaveFogmComTelegramTemplate(body, callbackBody);
  const supabase = await createUserClient();
  const current = await getFogmComTemplate();
  const confirmation = await getFogmComConfirmationTemplate();
  const { data, error } = await supabase
    .from("fogm_com_notification_templates")
    .upsert({
      id: 1,
      subject: current.subject,
      body_html: current.bodyHtml,
      confirmation_subject: confirmation.subject,
      confirmation_body_html: confirmation.bodyHtml,
      telegram_body: body,
      telegram_callback_body: callbackBody,
      updated_at: new Date().toISOString(),
    })
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Telegram template could not be saved.");
  return { body, callbackBody, updatedAt: new Date().toISOString() };
}

export async function listSiteLogs(site: "fogm.ae" | "fogm.com"): Promise<NotificationLog[]> {
  const [logs, leads, inquiries] = await Promise.all([listLogs(), listLeads(), listFogmComInquiries()]);
  const aeIds = new Set(leads.map((lead) => lead.id));
  const comIds = new Set(inquiries.map((inquiry) => inquiry.id));
  return logs.filter((log) => {
    if (!log.leadId) return site === "fogm.ae";
    if (site === "fogm.com") return comIds.has(log.leadId);
    return aeIds.has(log.leadId) || !comIds.has(log.leadId);
  });
}

export async function listLogs(): Promise<NotificationLog[]> {
  if (localEnabled()) return local.localListLogs();
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("inquiry_notification_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    leadId: row.lead_id,
    channel: row.channel,
    recipient: row.recipient,
    status: row.status,
    error: row.error,
    createdAt: row.created_at,
  }));
}

export async function addLog(log: Omit<NotificationLog, "id" | "createdAt">) {
  if (localEnabled()) return local.localAddLog(log);
  const supabase = createServiceClient();
  const { error } = await supabase.from("inquiry_notification_logs").insert({
    lead_id: log.leadId,
    channel: log.channel,
    recipient: log.recipient,
    status: log.status,
    error: log.error,
  });
  if (error) throw new Error(error.message);
}

export async function checkRateLimit(key: string, limit: number, windowSeconds: number) {
  if (localEnabled()) return local.localCheckRateLimit(key, limit, windowSeconds);
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("inquiry_check_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(error.message);
  return Boolean(data);
}
