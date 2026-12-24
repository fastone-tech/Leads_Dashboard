import "server-only";
import nodemailer from "nodemailer";
import { smtpConfigured, smtpCredentials, telegramConfigured, type SmtpSite } from "./config";
import { sendTelegramMessage, telegramInquiryMessage, telegramLeadMessage } from "./telegram";
import {
  addLog,
  getConfirmationTemplate,
  getFogmComConfirmationTemplate,
  getFogmComSettings,
  getFogmComTelegramTemplate,
  getFogmComTemplate,
  getSettings,
  getTelegramTemplate,
  getTemplate,
} from "./store";
import { isAeCallbackLead, renderTemplate } from "./template";
import type { FogmComInquiry, Lead, NotificationSettings } from "./types";

function stripHeaderBreaks(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function mailerFor(site: SmtpSite, fromName: string, fromEmail: string) {
  const credentials = smtpCredentials(site);
  const fromAddress = stripHeaderBreaks(fromEmail) || credentials.user;
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  return {
    fromAddress,
    fromHeader: `"${fromName}" <${fromAddress}>`,
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: credentials.user,
        pass: credentials.pass,
      },
    }),
  };
}

function htmlToText(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

async function notifyTelegram(
  leadId: string,
  settings: NotificationSettings,
  text: string,
  formEnabled: boolean,
  formLabel: string,
) {
  if (!settings.addedMethods.includes("telegram")) return;

  if (!settings.telegramEnabled) {
    await addLog({
      leadId,
      channel: "telegram",
      recipient: settings.telegramChatId || null,
      status: "skipped",
      error: "Telegram notifications are turned off.",
    });
    return;
  }

  if (!formEnabled) {
    await addLog({
      leadId,
      channel: "telegram",
      recipient: settings.telegramChatId || null,
      status: "skipped",
      error: `Telegram notifications for the ${formLabel} form are turned off.`,
    });
    return;
  }

  if (!settings.telegramChatId) {
    await addLog({
      leadId,
      channel: "telegram",
      recipient: null,
      status: "failed",
      error: "Telegram chat ID is missing.",
    });
    return;
  }

  if (!telegramConfigured()) {
    await addLog({
      leadId,
      channel: "telegram",
      recipient: settings.telegramChatId,
      status: "failed",
      error: "Telegram bot token is not configured.",
    });
    return;
  }

  try {
    await sendTelegramMessage(settings.telegramChatId, text);
    await addLog({
      leadId,
      channel: "telegram",
      recipient: settings.telegramChatId,
      status: "sent",
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Telegram delivery failed.";
    await addLog({
      leadId,
      channel: "telegram",
      recipient: settings.telegramChatId,
      status: "failed",
      error: message.slice(0, 300),
    });
  }
}

async function notifyPendingChannel(
  leadId: string,
  channel: "telegram" | "sms" | "whatsapp",
  added: boolean,
  enabled: boolean,
  recipient: string,
  offMessage: string,
  pendingMessage: string,
) {
  if (!added) return;
  await addLog({
    leadId,
    channel,
    recipient: recipient || null,
    status: "skipped",
    error: enabled ? pendingMessage : offMessage,
  });
}

export async function notifyLead(lead: Lead) {
  const settings = await getSettings();
  const telegramTemplate = await getTelegramTemplate();
  const callbackLead = isAeCallbackLead(lead);
  await notifyTelegram(
    lead.id,
    settings,
    telegramLeadMessage(lead, telegramTemplate),
    callbackLead ? settings.telegramCallbackEnabled : settings.telegramPrimaryEnabled,
    callbackLead ? "Call back" : "Open an Account",
  );
  await notifyPendingChannel(
    lead.id,
    "sms",
    settings.addedMethods.includes("sms"),
    settings.smsEnabled,
    settings.smsNumber,
    "SMS notifications are turned off.",
    "SMS alerts are not connected yet.",
  );
  await notifyPendingChannel(
    lead.id,
    "whatsapp",
    settings.addedMethods.includes("whatsapp"),
    settings.whatsappEnabled,
    settings.whatsappNumber,
    "WhatsApp notifications are turned off.",
    "WhatsApp alerts are not connected yet.",
  );

  if (!smtpConfigured("fogm.ae")) {
    if (settings.emailEnabled) {
      await addLog({
        leadId: lead.id,
        channel: "email",
        recipient: settings.recipients.join(", "),
        status: "failed",
        error: "Gmail SMTP is not configured.",
      });
    }
    if (lead.email) {
      await addLog({
        leadId: lead.id,
        channel: "confirmation",
        recipient: lead.email,
        status: "failed",
        error: "Gmail SMTP is not configured.",
      });
    }
    return;
  }

  const fromName = stripHeaderBreaks(settings.fromName).replaceAll('"', "");
  const { fromAddress, fromHeader, transporter } = mailerFor("fogm.ae", fromName, settings.fromEmail);

  if (!settings.emailEnabled) {
    await addLog({
      leadId: lead.id,
      channel: "email",
      recipient: settings.recipients.join(", "),
      status: "skipped",
      error: "Email notifications are turned off.",
    });
  } else {
    const template = await getTemplate();
    const subject = stripHeaderBreaks(renderTemplate(template.subject, lead, false));
    const html = renderTemplate(template.bodyHtml, lead, true);

    for (const recipient of settings.recipients) {
      try {
        await transporter.sendMail({
          from: fromHeader,
          to: recipient,
          replyTo: lead.email || undefined,
          subject,
          html,
          text: htmlToText(html),
        });
        await addLog({
          leadId: lead.id,
          channel: "email",
          recipient,
          status: "sent",
          error: null,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Email delivery failed.";
        await addLog({
          leadId: lead.id,
          channel: "email",
          recipient,
          status: "failed",
          error: message.slice(0, 300),
        });
      }
    }
  }

  if (!lead.email) return;

  const confirmation = await getConfirmationTemplate();
  const confirmationSubject = stripHeaderBreaks(renderTemplate(confirmation.subject, lead, false));
  const confirmationHtml = renderTemplate(confirmation.bodyHtml, lead, true);
  try {
    await transporter.sendMail({
      from: fromHeader,
      to: lead.email,
      replyTo: settings.recipients[0] || fromAddress,
      subject: confirmationSubject,
      html: confirmationHtml,
      text: htmlToText(confirmationHtml),
    });
    await addLog({
      leadId: lead.id,
      channel: "confirmation",
      recipient: lead.email,
      status: "sent",
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Email delivery failed.";
    await addLog({
      leadId: lead.id,
      channel: "confirmation",
      recipient: lead.email,
      status: "failed",
      error: message.slice(0, 300),
    });
  }
}

export async function notifyFogmComInquiry(inquiry: FogmComInquiry) {
  const settings = await getFogmComSettings();

  const telegramTemplate = await getFogmComTelegramTemplate();
  const callbackInquiry = inquiry.formType === "callback";
  await notifyTelegram(
    inquiry.id,
    settings,
    telegramInquiryMessage(inquiry, telegramTemplate),
    callbackInquiry ? settings.telegramCallbackEnabled : settings.telegramPrimaryEnabled,
    callbackInquiry ? "Call back" : "Contact",
  );
  await notifyPendingChannel(
    inquiry.id,
    "sms",
    settings.addedMethods.includes("sms"),
    settings.smsEnabled,
    settings.smsNumber,
    "SMS notifications are turned off.",
    "SMS alerts are not connected yet.",
  );
  await notifyPendingChannel(
    inquiry.id,
    "whatsapp",
    settings.addedMethods.includes("whatsapp"),
    settings.whatsappEnabled,
    settings.whatsappNumber,
    "WhatsApp notifications are turned off.",
    "WhatsApp alerts are not connected yet.",
  );

  if (!smtpConfigured("fogm.com")) {
    if (settings.emailEnabled) {
      await addLog({
        leadId: inquiry.id,
        channel: "email",
        recipient: settings.recipients.join(", "),
        status: "failed",
        error: "Gmail SMTP is not configured.",
      });
    }
    if (inquiry.email) {
      await addLog({
        leadId: inquiry.id,
        channel: "confirmation",
        recipient: inquiry.email,
        status: "failed",
        error: "Gmail SMTP is not configured.",
      });
    }
    return;
  }

  const fromName = stripHeaderBreaks(settings.fromName).replaceAll('"', "");
  const { fromAddress, fromHeader, transporter } = mailerFor("fogm.com", fromName, settings.fromEmail);

  if (!settings.emailEnabled) {
    await addLog({
      leadId: inquiry.id,
      channel: "email",
      recipient: settings.recipients.join(", "),
      status: "skipped",
      error: "Email notifications are turned off.",
    });
  } else {
    const template = await getFogmComTemplate();
    const subject = stripHeaderBreaks(renderTemplate(template.subject, inquiry, false));
    const html = renderTemplate(template.bodyHtml, inquiry, true);

    for (const recipient of settings.recipients) {
      try {
        await transporter.sendMail({
          from: fromHeader,
          to: recipient,
          replyTo: inquiry.email || undefined,
          subject,
          html,
          text: htmlToText(html),
        });
        await addLog({
          leadId: inquiry.id,
          channel: "email",
          recipient,
          status: "sent",
          error: null,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Email delivery failed.";
        await addLog({
          leadId: inquiry.id,
          channel: "email",
          recipient,
          status: "failed",
          error: message.slice(0, 300),
        });
      }
    }
  }

  if (!inquiry.email) return;

  const confirmation = await getFogmComConfirmationTemplate();
  const confirmationSubject = stripHeaderBreaks(renderTemplate(confirmation.subject, inquiry, false));
  const confirmationHtml = renderTemplate(confirmation.bodyHtml, inquiry, true);
  try {
    await transporter.sendMail({
      from: fromHeader,
      to: inquiry.email,
      replyTo: settings.recipients[0] || fromAddress,
      subject: confirmationSubject,
      html: confirmationHtml,
      text: htmlToText(confirmationHtml),
    });
    await addLog({
      leadId: inquiry.id,
      channel: "confirmation",
      recipient: inquiry.email,
      status: "sent",
      error: null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Email delivery failed.";
    await addLog({
      leadId: inquiry.id,
      channel: "confirmation",
      recipient: inquiry.email,
      status: "failed",
      error: message.slice(0, 300),
    });
  }
}
