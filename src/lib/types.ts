export type LeadStatus = "new" | "contacted" | "closed";

export type FogmComFormType = "contact" | "callback";

export type Lead = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  accountType: string;
  platform: string;
  notes: string;
  consent: boolean;
  source: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
};

export type FogmComInquiry = {
  id: string;
  formType: FogmComFormType;
  name: string;
  email: string;
  phone: string;
  country: string;
  topic: string;
  message: string;
  source: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
};

export type ExtraNotificationMethod = "telegram" | "sms" | "whatsapp";

export type NotificationSettings = {
  emailEnabled: boolean;
  telegramEnabled: boolean;
  telegramChatId: string;
  telegramPrimaryEnabled: boolean;
  telegramCallbackEnabled: boolean;
  smsEnabled: boolean;
  smsNumber: string;
  whatsappEnabled: boolean;
  whatsappNumber: string;
  addedMethods: ExtraNotificationMethod[];
  recipients: string[];
  fromName: string;
  fromEmail: string;
  updatedAt: string;
};

export type NotificationTemplate = {
  subject: string;
  bodyHtml: string;
  updatedAt: string;
};

export type TemplateKind = "team" | "confirmation";

export type TelegramTemplate = {
  body: string;
  callbackBody: string;
  updatedAt: string;
};

export type TelegramFormTab = "primary" | "callback";

export type NotificationLog = {
  id: string;
  leadId: string | null;
  channel: string;
  recipient: string | null;
  status: "sent" | "failed" | "skipped";
  error: string | null;
  createdAt: string;
};

export type AdminSession = {
  id: string;
  email: string;
};

export const LEGACY_DEFAULT_BODY = `<h2>New account request</h2>
<p><strong>Name:</strong> {{firstName}} {{lastName}}</p>
<p><strong>Email:</strong> {{email}}</p>
<p><strong>Phone:</strong> {{phone}}</p>
<p><strong>Country:</strong> {{country}}</p>
<p><strong>Account type:</strong> {{accountType}}</p>
<p><strong>Platform:</strong> {{platform}}</p>
<p><strong>Notes:</strong> {{notes}}</p>
<p><strong>Received:</strong> {{submittedAt}}</p>`;

const font = "font-family:Inter,'Segoe UI',Arial,sans-serif;";

export const DEFAULT_TEMPLATE: NotificationTemplate = {
  subject: "New FOGM account request — {{firstName}} {{lastName}}",
  bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f9;padding:28px 12px;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e6e8ee;border-radius:20px;overflow:hidden;">
        <tr>
          <td style="padding:20px 22px 0;">
            <div style="${font}font-size:18px;line-height:24px;font-weight:800;letter-spacing:0.04em;color:#000000;">FOGM</div>
            <div style="margin-top:10px;height:3px;width:32px;border-radius:999px;background:#3533cd;"></div>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 22px 18px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e4e6ed;border-radius:16px;">
              <tr>
                <td style="padding:14px 16px 12px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td valign="middle">
                        <span style="display:inline-block;padding:3px 9px;border:1px solid #e6e8ee;border-radius:999px;${font}font-size:12px;line-height:18px;font-weight:600;color:#43485a;">{{accountType}}</span>
                      </td>
                      <td valign="middle" align="right" style="${font}font-size:12px;line-height:18px;color:#6b7180;white-space:nowrap;">{{platform}} · {{submittedAt}}</td>
                    </tr>
                  </table>
                  <div style="margin:10px 0 2px;${font}font-size:16px;line-height:22px;font-weight:700;color:#12142a;">{{firstName}} {{lastName}}</div>
                  <div style="${font}font-size:13px;line-height:20px;color:#43485a;"><a href="mailto:{{email}}" style="color:#3533cd;text-decoration:none;">{{email}}</a> · {{phone}}</div>
                  <div style="margin-top:2px;${font}font-size:12px;line-height:18px;color:#6b7180;">{{country}} · {{notes}}</div>
                </td>
              </tr>
            </table>
            <a href="mailto:{{email}}" style="display:inline-block;margin-top:16px;padding:10px 16px;border-radius:12px;background:#3533cd;${font}font-size:14px;line-height:20px;font-weight:600;color:#ffffff;text-decoration:none;">Reply to {{firstName}}</a>
          </td>
        </tr>
        <tr>
          <td style="padding:12px 22px;background:#fafbfc;border-top:1px solid #eceef3;${font}font-size:12px;line-height:18px;color:#6b7180;">
            Sent by FOGM Inquiry Leads · {{source}}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`,
  updatedAt: new Date(0).toISOString(),
};

export const DEFAULT_CONFIRMATION_TEMPLATE: NotificationTemplate = {
  subject: "We received your FOGM account request",
  bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f9;padding:28px 12px;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e6e8ee;border-radius:20px;overflow:hidden;">
        <tr>
          <td style="padding:20px 22px 0;">
            <div style="${font}font-size:18px;line-height:24px;font-weight:800;letter-spacing:0.04em;color:#000000;">FOGM</div>
            <div style="margin-top:10px;height:3px;width:32px;border-radius:999px;background:#3533cd;"></div>
          </td>
        </tr>
        <tr>
          <td style="padding:18px 22px 8px;">
            <div style="${font}font-size:20px;line-height:28px;font-weight:700;color:#12142a;">Request received</div>
            <p style="margin:10px 0 0;${font}font-size:14px;line-height:22px;color:#43485a;">Thank you, {{firstName}}. We have received your details, and our team will get back to you soon.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:8px 22px 18px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e4e6ed;border-radius:16px;">
              <tr>
                <td style="padding:14px 16px 12px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td valign="middle">
                        <span style="display:inline-block;padding:3px 9px;border:1px solid #e6e8ee;border-radius:999px;${font}font-size:12px;line-height:18px;font-weight:600;color:#43485a;">{{accountType}}</span>
                      </td>
                      <td valign="middle" align="right" style="${font}font-size:12px;line-height:18px;color:#6b7180;white-space:nowrap;">{{platform}} · {{submittedAt}}</td>
                    </tr>
                  </table>
                  <div style="margin:10px 0 2px;${font}font-size:16px;line-height:22px;font-weight:700;color:#12142a;">{{firstName}} {{lastName}}</div>
                  <div style="${font}font-size:13px;line-height:20px;color:#43485a;">{{email}} · {{phone}}</div>
                  <div style="margin-top:2px;${font}font-size:12px;line-height:18px;color:#6b7180;">{{country}}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:12px 22px;background:#fafbfc;border-top:1px solid #eceef3;${font}font-size:12px;line-height:18px;color:#6b7180;">
            FastOne Global Markets LLC · This message confirms your Open an Account request.
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`,
  updatedAt: new Date(0).toISOString(),
};

export const DEFAULT_FOGM_COM_TEMPLATE: NotificationTemplate = {
  subject: "New FOGM.COM {{formType}} — {{name}}",
  bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f9;padding:28px 12px;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e6e8ee;border-radius:20px;overflow:hidden;">
        <tr>
          <td style="padding:20px 22px 0;">
            <div style="${font}font-size:18px;line-height:24px;font-weight:800;letter-spacing:0.04em;color:#000000;">FOGM.COM</div>
            <div style="margin-top:10px;height:3px;width:32px;border-radius:999px;background:#3533cd;"></div>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 22px 18px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e4e6ed;border-radius:16px;">
              <tr>
                <td style="padding:14px 16px 12px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td valign="middle">
                        <span style="display:inline-block;padding:3px 9px;border:1px solid #e6e8ee;border-radius:999px;${font}font-size:12px;line-height:18px;font-weight:600;color:#43485a;">{{formType}}</span>
                      </td>
                      <td valign="middle" align="right" style="${font}font-size:12px;line-height:18px;color:#6b7180;white-space:nowrap;">{{topic}} · {{submittedAt}}</td>
                    </tr>
                  </table>
                  <div style="margin:10px 0 2px;${font}font-size:16px;line-height:22px;font-weight:700;color:#12142a;">{{name}}</div>
                  <div style="${font}font-size:13px;line-height:20px;color:#43485a;"><a href="mailto:{{email}}" style="color:#3533cd;text-decoration:none;">{{email}}</a> · {{phone}}</div>
                  <div style="margin-top:2px;${font}font-size:12px;line-height:18px;color:#6b7180;">{{country}} · {{message}}</div>
                </td>
              </tr>
            </table>
            <a href="mailto:{{email}}" style="display:inline-block;margin-top:16px;padding:10px 16px;border-radius:12px;background:#3533cd;${font}font-size:14px;line-height:20px;font-weight:600;color:#ffffff;text-decoration:none;">Reply to {{firstName}}</a>
          </td>
        </tr>
        <tr>
          <td style="padding:12px 22px;background:#fafbfc;border-top:1px solid #eceef3;${font}font-size:12px;line-height:18px;color:#6b7180;">
            Sent by FOGM Inquiry Leads · {{source}}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`,
  updatedAt: new Date(0).toISOString(),
};

export const DEFAULT_FOGM_COM_CONFIRMATION_TEMPLATE: NotificationTemplate = {
  subject: "We received your FOGM.COM message",
  bodyHtml: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f9;padding:28px 12px;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e6e8ee;border-radius:20px;overflow:hidden;">
        <tr>
          <td style="padding:20px 22px 0;">
            <div style="${font}font-size:18px;line-height:24px;font-weight:800;letter-spacing:0.04em;color:#000000;">FOGM.COM</div>
            <div style="margin-top:10px;height:3px;width:32px;border-radius:999px;background:#3533cd;"></div>
          </td>
        </tr>
        <tr>
          <td style="padding:18px 22px 8px;">
            <div style="${font}font-size:20px;line-height:28px;font-weight:700;color:#12142a;">Message received</div>
            <p style="margin:10px 0 0;${font}font-size:14px;line-height:22px;color:#43485a;">Thank you, {{firstName}}. We have received your {{formType}} request, and our team will get back to you soon.</p>
          </td>
        </tr>
        <tr>
          <td style="padding:8px 22px 18px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e4e6ed;border-radius:16px;">
              <tr>
                <td style="padding:14px 16px 12px;">
                  <div style="margin:10px 0 2px;${font}font-size:16px;line-height:22px;font-weight:700;color:#12142a;">{{name}}</div>
                  <div style="${font}font-size:13px;line-height:20px;color:#43485a;">{{email}} · {{phone}}</div>
                  <div style="margin-top:2px;${font}font-size:12px;line-height:18px;color:#6b7180;">{{message}}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:12px 22px;background:#fafbfc;border-top:1px solid #eceef3;${font}font-size:12px;line-height:18px;color:#6b7180;">
            Fastone Markets · This message confirms your website enquiry.
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`,
  updatedAt: new Date(0).toISOString(),
};

export const DEFAULT_TELEGRAM_TEMPLATE: TelegramTemplate = {
  body: `New FOGM.AE account request
Sent from: {{site}}
Form: {{form}}
Name: {{firstName}} {{lastName}}
Email: {{email}}
Phone: {{phone}}
Country: {{country}}
Account type: {{accountType}}
Platform: {{platform}}
Notes: {{notes}}`,
  callbackBody: `New FOGM.AE call back request
Sent from: {{site}}
Form: {{form}}
Name: {{firstName}} {{lastName}}
Phone: {{phone}}
Country: {{country}}
Topic: {{accountType}}
Notes: {{notes}}`,
  updatedAt: new Date(0).toISOString(),
};

export const DEFAULT_FOGM_COM_TELEGRAM_TEMPLATE: TelegramTemplate = {
  body: `New FOGM.COM contact inquiry
Sent from: {{site}}
Form: {{form}}
Name: {{name}}
Email: {{email}}
Phone: {{phone}}
Country: {{country}}
Topic: {{topic}}
Message: {{message}}`,
  callbackBody: `New FOGM.COM call back request
Sent from: {{site}}
Form: {{form}}
Name: {{name}}
Phone: {{phone}}
Country: {{country}}
Topic: {{topic}}
Message: {{message}}`,
  updatedAt: new Date(0).toISOString(),
};

export const EXTRA_NOTIFICATION_METHODS: ExtraNotificationMethod[] = ["telegram", "sms", "whatsapp"];

export const DEFAULT_SETTINGS: NotificationSettings = {
  emailEnabled: true,
  telegramEnabled: false,
  telegramChatId: "",
  telegramPrimaryEnabled: true,
  telegramCallbackEnabled: true,
  smsEnabled: false,
  smsNumber: "",
  whatsappEnabled: false,
  whatsappNumber: "",
  addedMethods: ["telegram"],
  recipients: ["support@fogm.com"],
  fromName: "FOGM Inquiries",
  fromEmail: "",
  updatedAt: new Date(0).toISOString(),
};

function normalizeAddedMethods(value: unknown): ExtraNotificationMethod[] {
  if (!Array.isArray(value)) return [...DEFAULT_SETTINGS.addedMethods];
  return EXTRA_NOTIFICATION_METHODS.filter((method) => value.includes(method));
}

export function normalizeSettings(settings: Partial<NotificationSettings> | null | undefined): NotificationSettings {
  return {
    emailEnabled: settings?.emailEnabled ?? DEFAULT_SETTINGS.emailEnabled,
    telegramEnabled: settings?.telegramEnabled ?? DEFAULT_SETTINGS.telegramEnabled,
    telegramChatId: settings?.telegramChatId ?? DEFAULT_SETTINGS.telegramChatId,
    telegramPrimaryEnabled: settings?.telegramPrimaryEnabled ?? DEFAULT_SETTINGS.telegramPrimaryEnabled,
    telegramCallbackEnabled: settings?.telegramCallbackEnabled ?? DEFAULT_SETTINGS.telegramCallbackEnabled,
    smsEnabled: settings?.smsEnabled ?? DEFAULT_SETTINGS.smsEnabled,
    smsNumber: settings?.smsNumber ?? DEFAULT_SETTINGS.smsNumber,
    whatsappEnabled: settings?.whatsappEnabled ?? DEFAULT_SETTINGS.whatsappEnabled,
    whatsappNumber: settings?.whatsappNumber ?? DEFAULT_SETTINGS.whatsappNumber,
    addedMethods: normalizeAddedMethods(settings?.addedMethods),
    recipients: settings?.recipients?.length ? settings.recipients : [...DEFAULT_SETTINGS.recipients],
    fromName: settings?.fromName || DEFAULT_SETTINGS.fromName,
    fromEmail: settings?.fromEmail ?? DEFAULT_SETTINGS.fromEmail,
    updatedAt: settings?.updatedAt || DEFAULT_SETTINGS.updatedAt,
  };
}
