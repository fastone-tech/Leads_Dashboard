import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { access } from "node:fs/promises";
import {
  DEFAULT_CONFIRMATION_TEMPLATE,
  DEFAULT_FOGM_COM_CONFIRMATION_TEMPLATE,
  DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE,
  DEFAULT_FOGM_COM_TEMPLATE,
  DEFAULT_SETTINGS,
  DEFAULT_TELEGRAM_TEMPLATE,
  DEFAULT_TEMPLATE,
  normalizeSettings,
  type FogmComInquiry,
  type Lead,
  type LeadStatus,
  type NotificationLog,
  type NotificationSettings,
  type NotificationTemplate,
  type TelegramTemplate,
} from "./types";
import type { FogmComCallbackInput, FogmComContactInput, LeadInput } from "./validation";

type RateLimit = { count: number; windowStart: number };

type LocalDb = {
  leads: Lead[];
  fogmComInquiries: FogmComInquiry[];
  settings: NotificationSettings;
  fogmComSettings: NotificationSettings;
  template: NotificationTemplate;
  confirmationTemplate: NotificationTemplate;
  fogmComTemplate: NotificationTemplate;
  fogmComConfirmationTemplate: NotificationTemplate;
  telegramTemplate: TelegramTemplate;
  fogmComTelegramTemplate: TelegramTemplate;
  logs: NotificationLog[];
  rateLimits: Record<string, RateLimit>;
};

const filePath = path.join(process.cwd(), ".data", "store.json");
let queue: Promise<unknown> = Promise.resolve();

function emptyDb(): LocalDb {
  return {
    leads: [],
    fogmComInquiries: [],
    settings: { ...DEFAULT_SETTINGS, recipients: [...DEFAULT_SETTINGS.recipients] },
    fogmComSettings: { ...DEFAULT_SETTINGS, recipients: [...DEFAULT_SETTINGS.recipients] },
    template: { ...DEFAULT_TEMPLATE },
    confirmationTemplate: { ...DEFAULT_CONFIRMATION_TEMPLATE },
    fogmComTemplate: { ...DEFAULT_FOGM_COM_TEMPLATE },
    fogmComConfirmationTemplate: { ...DEFAULT_FOGM_COM_CONFIRMATION_TEMPLATE },
    telegramTemplate: { ...DEFAULT_TELEGRAM_TEMPLATE },
    fogmComTelegramTemplate: { ...DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE },
    logs: [],
    rateLimits: {},
  };
}

async function readDb(): Promise<LocalDb> {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as LocalDb;
    const settings = parsed.settings || emptyDb().settings;
    const unsavedComSettings =
      !parsed.fogmComSettings || parsed.fogmComSettings.updatedAt === new Date(0).toISOString();
    return {
      ...emptyDb(),
      ...parsed,
      fogmComInquiries: Array.isArray(parsed.fogmComInquiries) ? parsed.fogmComInquiries : [],
      fogmComSettings: unsavedComSettings
        ? { ...settings, recipients: [...settings.recipients] }
        : parsed.fogmComSettings,
      fogmComTemplate: parsed.fogmComTemplate || { ...DEFAULT_FOGM_COM_TEMPLATE },
      fogmComConfirmationTemplate: parsed.fogmComConfirmationTemplate || { ...DEFAULT_FOGM_COM_CONFIRMATION_TEMPLATE },
      telegramTemplate: {
        ...DEFAULT_TELEGRAM_TEMPLATE,
        ...parsed.telegramTemplate,
        body: parsed.telegramTemplate?.body || DEFAULT_TELEGRAM_TEMPLATE.body,
        callbackBody: parsed.telegramTemplate?.callbackBody || DEFAULT_TELEGRAM_TEMPLATE.callbackBody,
      },
      fogmComTelegramTemplate: {
        ...DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE,
        ...parsed.fogmComTelegramTemplate,
        body: parsed.fogmComTelegramTemplate?.body || DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE.body,
        callbackBody: parsed.fogmComTelegramTemplate?.callbackBody || DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE.callbackBody,
      },
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyDb();
    throw error;
  }
}

async function writeDb(db: LocalDb) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temp = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(db, null, 2), "utf8");
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await rename(temp, filePath);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      const tempExists = await access(temp).then(() => true).catch(() => false);
      if (!tempExists) return;
      if ((code !== "EPERM" && code !== "EEXIST" && code !== "EBUSY") || attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 40 * (attempt + 1)));
    }
  }
}

function withDb<T>(fn: (db: LocalDb) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await readDb();
    const result = await fn(db);
    await writeDb(db);
    return result;
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function localInsertLead(input: LeadInput): Promise<Lead> {
  return withDb((db) => {
    const now = new Date().toISOString();
    const lead: Lead = {
      id: randomUUID(),
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      country: input.country,
      accountType: input.accountType,
      platform: input.platform,
      notes: input.notes === "—" ? "" : input.notes,
      consent: input.consent,
      source: input.source,
      status: "new",
      createdAt: now,
      updatedAt: now,
    };
    db.leads.unshift(lead);
    return lead;
  });
}

export async function localListLeads(): Promise<Lead[]> {
  return withDb((db) => [...db.leads]);
}

export async function localGetLead(id: string): Promise<Lead | null> {
  return withDb((db) => db.leads.find((lead) => lead.id === id) ?? null);
}

export async function localUpdateLeadStatus(id: string, status: LeadStatus): Promise<Lead | null> {
  return withDb((db) => {
    const lead = db.leads.find((item) => item.id === id);
    if (!lead) return null;
    lead.status = status;
    lead.updatedAt = new Date().toISOString();
    return lead;
  });
}

function insertFogmComInquiry(
  db: LocalDb,
  inquiry: Omit<FogmComInquiry, "id" | "status" | "createdAt" | "updatedAt">,
): FogmComInquiry {
  const now = new Date().toISOString();
  const record: FogmComInquiry = {
    ...inquiry,
    id: randomUUID(),
    status: "new",
    createdAt: now,
    updatedAt: now,
  };
  db.fogmComInquiries.unshift(record);
  return record;
}

export async function localInsertFogmComContact(input: FogmComContactInput): Promise<FogmComInquiry> {
  return withDb((db) =>
    insertFogmComInquiry(db, {
      formType: "contact",
      name: input.name,
      email: input.email,
      phone: input.phone,
      country: input.country,
      topic: input.topic,
      message: input.message,
      source: "fogm.com — Contact form",
    }),
  );
}

export async function localInsertFogmComCallback(input: FogmComCallbackInput): Promise<FogmComInquiry> {
  return withDb((db) =>
    insertFogmComInquiry(db, {
      formType: "callback",
      name: input.name,
      email: "",
      phone: input.phone,
      country: input.country,
      topic: input.topic,
      message: input.message || "Call back requested.",
      source: "fogm.com — Call back form",
    }),
  );
}

export async function localListFogmComInquiries(): Promise<FogmComInquiry[]> {
  return withDb((db) => [...db.fogmComInquiries]);
}

export async function localGetFogmComInquiry(id: string): Promise<FogmComInquiry | null> {
  return withDb((db) => db.fogmComInquiries.find((item) => item.id === id) ?? null);
}

export async function localUpdateFogmComInquiryStatus(id: string, status: LeadStatus): Promise<FogmComInquiry | null> {
  return withDb((db) => {
    const inquiry = db.fogmComInquiries.find((item) => item.id === id);
    if (!inquiry) return null;
    inquiry.status = status;
    inquiry.updatedAt = new Date().toISOString();
    return inquiry;
  });
}

export async function localGetSettings(): Promise<NotificationSettings> {
  return withDb((db) => normalizeSettings(db.settings));
}

export async function localGetFogmComSettings(): Promise<NotificationSettings> {
  return withDb((db) => normalizeSettings(db.fogmComSettings));
}

export async function localSaveSettings(settings: Omit<NotificationSettings, "updatedAt">) {
  return withDb((db) => {
    db.settings = { ...settings, updatedAt: new Date().toISOString() };
    return db.settings;
  });
}

export async function localSaveFogmComSettings(settings: Omit<NotificationSettings, "updatedAt">) {
  return withDb((db) => {
    db.fogmComSettings = { ...settings, updatedAt: new Date().toISOString() };
    return db.fogmComSettings;
  });
}

export async function localGetTemplate(): Promise<NotificationTemplate> {
  return withDb((db) => db.template);
}

export async function localGetConfirmationTemplate(): Promise<NotificationTemplate> {
  return withDb((db) => db.confirmationTemplate || { ...DEFAULT_CONFIRMATION_TEMPLATE });
}

export async function localSaveTemplate(template: Pick<NotificationTemplate, "subject" | "bodyHtml">) {
  return withDb((db) => {
    db.template = { ...template, updatedAt: new Date().toISOString() };
    return db.template;
  });
}

export async function localSaveConfirmationTemplate(template: Pick<NotificationTemplate, "subject" | "bodyHtml">) {
  return withDb((db) => {
    db.confirmationTemplate = { ...template, updatedAt: new Date().toISOString() };
    return db.confirmationTemplate;
  });
}

export async function localGetFogmComTemplate(): Promise<NotificationTemplate> {
  return withDb((db) => db.fogmComTemplate || { ...DEFAULT_FOGM_COM_TEMPLATE });
}

export async function localGetFogmComConfirmationTemplate(): Promise<NotificationTemplate> {
  return withDb((db) => db.fogmComConfirmationTemplate || { ...DEFAULT_FOGM_COM_CONFIRMATION_TEMPLATE });
}

export async function localSaveFogmComTemplate(template: Pick<NotificationTemplate, "subject" | "bodyHtml">) {
  return withDb((db) => {
    db.fogmComTemplate = { ...template, updatedAt: new Date().toISOString() };
    return db.fogmComTemplate;
  });
}

export async function localSaveFogmComConfirmationTemplate(template: Pick<NotificationTemplate, "subject" | "bodyHtml">) {
  return withDb((db) => {
    db.fogmComConfirmationTemplate = { ...template, updatedAt: new Date().toISOString() };
    return db.fogmComConfirmationTemplate;
  });
}

export async function localGetTelegramTemplate(): Promise<TelegramTemplate> {
  return withDb((db) => db.telegramTemplate || { ...DEFAULT_TELEGRAM_TEMPLATE });
}

export async function localGetFogmComTelegramTemplate(): Promise<TelegramTemplate> {
  return withDb((db) => db.fogmComTelegramTemplate || { ...DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE });
}

export async function localSaveTelegramTemplate(body: string, callbackBody: string) {
  return withDb((db) => {
    db.telegramTemplate = { body, callbackBody, updatedAt: new Date().toISOString() };
    return db.telegramTemplate;
  });
}

export async function localSaveFogmComTelegramTemplate(body: string, callbackBody: string) {
  return withDb((db) => {
    db.fogmComTelegramTemplate = { body, callbackBody, updatedAt: new Date().toISOString() };
    return db.fogmComTelegramTemplate;
  });
}

export async function localListLogs(): Promise<NotificationLog[]> {
  return withDb((db) => [...db.logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 200));
}

export async function localAddLog(log: Omit<NotificationLog, "id" | "createdAt">) {
  return withDb((db) => {
    db.logs.unshift({ ...log, id: randomUUID(), createdAt: new Date().toISOString() });
    db.logs = db.logs.slice(0, 500);
  });
}

export async function localCheckRateLimit(key: string, limit: number, windowSeconds: number) {
  return withDb((db) => {
    const now = Date.now();
    const current = db.rateLimits[key];
    if (!current || current.windowStart < now - windowSeconds * 1000) {
      db.rateLimits[key] = { count: 1, windowStart: now };
      return true;
    }
    current.count += 1;
    return current.count <= limit;
  });
}
