"use client";

import { useRef } from "react";
import { escapeHtml, renderTemplate } from "@/lib/template";
import type { FogmComInquiry, Lead, NotificationTemplate } from "@/lib/types";

export const sampleLead: Lead = {
  id: "sample",
  firstName: "Aisha",
  lastName: "Rahman",
  email: "aisha@example.com",
  phone: "+971 50 000 0000",
  country: "United Arab Emirates",
  accountType: "Standard",
  platform: "MetaTrader 5",
  notes: "Please call in the afternoon.",
  consent: true,
  source: "FOGM website — Open an Account form",
  status: "new",
  createdAt: "2026-12-21T05:00:00.000Z",
  updatedAt: "2026-12-21T05:00:00.000Z",
};

export const sampleFogmComInquiry: FogmComInquiry = {
  id: "sample-com",
  formType: "contact",
  name: "Aisha Rahman",
  email: "aisha@example.com",
  phone: "+971 50 000 0000",
  country: "United Arab Emirates",
  topic: "Opening an account",
  message: "Please call in the afternoon.",
  source: "FOGM.COM website — Contact form",
  status: "new",
  createdAt: "2026-12-21T05:00:00.000Z",
  updatedAt: "2026-12-21T05:00:00.000Z",
};

export function emailDocument(subject: string, bodyHtml: string, sample: Lead | FogmComInquiry = sampleLead) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(
    renderTemplate(subject, sample, false),
  )}</title></head><body style="margin:0;background:#f4f5f9;font-family:Inter,Arial,sans-serif;">${renderTemplate(
    bodyHtml,
    sample,
    true,
  )}</body></html>`;
}

export default function NotificationPreview({
  template,
  fromName,
  recipients,
  emailEnabled,
  sample = sampleLead,
}: {
  template: NotificationTemplate;
  fromName: string;
  recipients: string[];
  emailEnabled: boolean;
  sample?: Lead | FogmComInquiry;
}) {
  const subject = renderTemplate(template.subject, sample, false);
  const to = recipients.filter(Boolean);
  const frameRef = useRef<HTMLIFrameElement>(null);

  function fitFrame() {
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    if (!frame || !doc) return;
    frame.style.height = "1px";
    const height = Math.ceil(doc.body?.getBoundingClientRect().height || doc.documentElement.scrollHeight);
    frame.style.height = `${height + 2}px`;
  }

  return (
    <div className="notification-preview" aria-label="Email preview">
      <div className="preview-heading">
        <div>
          <h2>Preview</h2>
          <p className="muted">How the email looks when a new request arrives.</p>
        </div>
        <span className={`badge ${emailEnabled ? "badge-sent" : "badge-skipped"}`}>
          {emailEnabled ? "Email on" : "Email off"}
        </span>
      </div>

      <div className={`inbox-preview${emailEnabled ? "" : " is-off"}`}>
        <div className="inbox-row">
          <span className="inbox-avatar" aria-hidden="true">
            F
          </span>
          <div className="inbox-main">
            <div className="inbox-top">
              <strong>{fromName || "FOGM Inquiries"}</strong>
              <span>Now</span>
            </div>
            <div className="inbox-subject">{subject}</div>
            <div className="inbox-to">To: {to.length ? to.join(", ") : "No recipients"}</div>
          </div>
        </div>
        <iframe
          ref={frameRef}
          className="preview notification-frame"
          title="Notification email preview"
          sandbox="allow-same-origin"
          srcDoc={emailDocument(template.subject, template.bodyHtml, sample)}
          onLoad={fitFrame}
        />
      </div>
    </div>
  );
}

export function EmailPreviewFrame({
  subject,
  bodyHtml,
  title,
  sample = sampleLead,
}: {
  subject: string;
  bodyHtml: string;
  title: string;
  sample?: Lead | FogmComInquiry;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  function fitFrame() {
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    if (!frame || !doc) return;
    frame.style.height = "1px";
    const height = Math.ceil(doc.body?.getBoundingClientRect().height || doc.documentElement.scrollHeight);
    frame.style.height = `${height + 2}px`;
  }

  return (
    <iframe
      ref={frameRef}
      className="preview notification-frame"
      title={title}
      sandbox="allow-same-origin"
      srcDoc={emailDocument(subject, bodyHtml, sample)}
      onLoad={fitFrame}
    />
  );
}

export function ChannelPreview({
  name,
  enabled,
  pending,
  sample = sampleLead,
}: {
  name: string;
  enabled: boolean;
  pending: string;
  sample?: Lead | FogmComInquiry;
}) {
  const previewName = "formType" in sample ? sample.name : `${sample.firstName} ${sample.lastName}`;
  const previewMeta =
    "formType" in sample
      ? `${sample.formType === "callback" ? "Call back" : "Contact"} · ${sample.topic || sample.phone}`
      : `${sample.accountType} · ${sample.platform}`;
  return (
    <div className={`telegram-preview${enabled ? "" : " is-off"}`}>
      <div className="telegram-preview-head">
        <strong>Preview</strong>
        <span className={`badge ${enabled ? "badge-sent" : "badge-skipped"}`}>
          {enabled ? `${name} on` : `${name} off`}
        </span>
      </div>
      <div className="telegram-bubble">
        <strong>{"formType" in sample ? "New FOGM.COM inquiry" : "New FOGM account request"}</strong>
        <span>{previewName}</span>
        <span>{sample.email || sample.phone}</span>
        <span>{previewMeta}</span>
      </div>
      <p className="hint">
        {enabled ? pending : `${name} is off. The preview and settings stay visible, and no alert is sent.`}
      </p>
    </div>
  );
}
