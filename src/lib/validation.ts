import { z } from "zod";

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ""));

export const leadInputSchema = z.object({
  firstName: text(80).pipe(z.string().min(1, "Enter your first name.")),
  lastName: text(80).pipe(z.string().min(1, "Enter your last name.")),
  email: z.string().trim().max(254).email("Enter a valid email."),
  phone: text(40).refine((value) => value.replace(/\D/g, "").length >= 7, "Enter a valid phone number."),
  country: text(80).pipe(z.string().min(1, "Select your country.")),
  accountType: text(80).pipe(z.string().min(1, "Select an account type.")),
  platform: text(40).pipe(z.string().min(1, "Select a platform.")),
  notes: text(2000).optional().default(""),
  consent: z.literal(true, { error: "Please confirm you agree to be contacted." }),
  company: z.string().max(200).optional().default(""),
  captchaToken: z.string().trim().max(4000).optional().default(""),
  source: text(120).optional().default("fogm.ae — Open an Account form"),
});

export type LeadInput = z.infer<typeof leadInputSchema>;

const optionalPhone = text(40).refine(
  (value) => !value || value.replace(/\D/g, "").length >= 7,
  "Enter a valid phone number.",
);

export const fogmComContactSchema = z.object({
  name: text(120).pipe(z.string().min(1, "Enter your full name.")),
  email: z.string().trim().max(254).email("Enter a valid email."),
  phone: optionalPhone.optional().default(""),
  country: text(80).optional().default(""),
  topic: text(80).pipe(z.string().min(1, "Select a topic.")),
  message: text(2000).pipe(z.string().min(1, "Please write a message.")),
  company: z.string().max(200).optional().default(""),
  captchaToken: z.string().trim().max(4000).optional().default(""),
});

export const fogmComCallbackSchema = z.object({
  name: text(120).pipe(z.string().min(1, "Enter your full name.")),
  phone: text(40).refine((value) => value.replace(/\D/g, "").length >= 7, "Enter the number we should call."),
  country: text(80).pipe(z.string().min(1, "Enter your country.")),
  topic: text(80).pipe(z.string().min(1, "Select a topic.")),
  message: text(2000).optional().default(""),
  company: z.string().max(200).optional().default(""),
  captchaToken: z.string().trim().max(4000).optional().default(""),
});

export const aeCallbackSchema = fogmComCallbackSchema;

export type FogmComContactInput = z.infer<typeof fogmComContactSchema>;
export type FogmComCallbackInput = z.infer<typeof fogmComCallbackSchema>;
export type AeCallbackInput = z.infer<typeof aeCallbackSchema>;

export const statusSchema = z.object({
  status: z.enum(["new", "contacted", "closed"]),
});

export const settingsSchema = z.object({
  emailEnabled: z.boolean(),
  telegramEnabled: z.boolean().optional().default(false),
  telegramChatId: text(80).optional().default(""),
  telegramPrimaryEnabled: z.boolean().optional().default(true),
  telegramCallbackEnabled: z.boolean().optional().default(true),
  smsEnabled: z.boolean().optional().default(false),
  smsNumber: text(40).optional().default(""),
  whatsappEnabled: z.boolean().optional().default(false),
  whatsappNumber: text(40).optional().default(""),
  addedMethods: z.array(z.enum(["telegram", "sms", "whatsapp"])).max(3).optional().default(["telegram"]),
  fromName: text(80).pipe(z.string().min(1, "Enter a sender name.")),
  fromEmail: z
    .string()
    .trim()
    .max(254)
    .refine((value) => !value || z.string().email().safeParse(value).success, "Enter a valid sending email.")
    .optional()
    .default(""),
  recipients: z
    .array(z.string().trim().email())
    .min(1, "Add at least one recipient.")
    .max(10, "Use at most 10 recipients."),
});

export const templateSchema = z.object({
  kind: z.enum(["team", "confirmation"]).optional().default("team"),
  subject: text(200).pipe(z.string().min(1, "Enter a subject.")),
  bodyHtml: z.string().trim().min(1, "Enter the email body.").max(20000),
});

export const telegramTemplateSchema = z.object({
  body: z.string().trim().min(1, "Enter the Telegram message.").max(4000),
  callbackBody: z.string().trim().min(1, "Enter the call back Telegram message.").max(4000),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email."),
  password: z.string().min(1, "Enter your password.").max(200),
});
