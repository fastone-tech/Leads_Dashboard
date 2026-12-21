import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  DEFAULT_CONFIRMATION_TEMPLATE,
  DEFAULT_SETTINGS,
  DEFAULT_TEMPLATE,
  normalizeSettings,
  type Lead,
  type LeadStatus,
  type NotificationLog,
  type NotificationSettings,
  type NotificationTemplate,
} from "./types";
import type { LeadInput } from "./validation";

type RateLimit = { count: number; windowStart: number };

type LocalDb = {
  leads: Lead[];
  settings: NotificationSettings;
  template: NotificationTemplate;
  confirmationTemplate: NotificationTemplate;
  logs: NotificationLog[];
  rateLimits: Record<string, RateLimit>;
};

const filePath = path.join(process.cwd(), ".data", "store.json");
let queue: Promise<unknown> = Promise.resolve();

function emptyDb(): LocalDb {
  return {
    leads: [],
    settings: { ...DEFAULT_SETTINGS, recipients: [...DEFAULT_SETTINGS.recipients] },
    template: { ...DEFAULT_TEMPLATE },
    confirmationTemplate: { ...DEFAULT_CONFIRMATION_TEMPLATE },
    logs: [],
    rateLimits: {},
  };
}

async function readDb(): Promise<LocalDb> {
  try {
    const raw = await readFile(filePath, "utf8");
    return { ...emptyDb(), ...(JSON.parse(raw) as LocalDb) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyDb();
    throw error;
  }
}

async function writeDb(db: LocalDb) {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temp = `${filePath}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(db, null, 2), "utf8");
  await rename(temp, filePath);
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

export async function localDeleteLead(id: string): Promise<Lead | null> {
  return withDb((db) => {
    const lead = db.leads.find((item) => item.id === id);
    if (!lead) return null;
    if (lead.status !== "closed") {
      throw new Error("Only closed leads can be deleted.");
    }
    db.leads = db.leads.filter((item) => item.id !== id);
    db.logs = db.logs.map((log) => (log.leadId === id ? { ...log, leadId: null } : log));
    return lead;
  });
}

export async function localGetSettings(): Promise<NotificationSettings> {
  return withDb((db) => normalizeSettings(db.settings));
}

export async function localSaveSettings(settings: Omit<NotificationSettings, "updatedAt">) {
  return withDb((db) => {
    db.settings = { ...settings, updatedAt: new Date().toISOString() };
    return db.settings;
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
