"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { renderTemplate } from "@/lib/template";
import type { NotificationTemplate, TemplateKind } from "@/lib/types";
import { EmailPreviewFrame, sampleFogmComInquiry, sampleLead } from "./NotificationPreview";

const leadPlaceholders = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "country",
  "accountType",
  "platform",
  "notes",
  "submittedAt",
  "status",
  "source",
];

const inquiryPlaceholders = [
  "name",
  "firstName",
  "email",
  "phone",
  "country",
  "topic",
  "message",
  "formType",
  "submittedAt",
  "status",
  "source",
];

const kinds: Array<{ id: TemplateKind; name: string; description: string }> = [
  {
    id: "team",
    name: "Team notification",
    description: "Sent to the team when a new request arrives.",
  },
  {
    id: "confirmation",
    name: "Applicant confirmation",
    description: "Sent to the applicant to confirm we received their details.",
  },
];

export default function TemplateForm({
  teamTemplate,
  confirmationTemplate,
  templateEndpoint = "/api/admin/template",
  site = "fogm.ae",
}: {
  teamTemplate: NotificationTemplate;
  confirmationTemplate: NotificationTemplate;
  templateEndpoint?: string;
  site?: "fogm.ae" | "fogm.com";
}) {
  const placeholders = site === "fogm.com" ? inquiryPlaceholders : leadPlaceholders;
  const sample = site === "fogm.com" ? sampleFogmComInquiry : sampleLead;
  const router = useRouter();
  const [kind, setKind] = useState<TemplateKind>("team");
  const [teamSubject, setTeamSubject] = useState(teamTemplate.subject);
  const [teamBody, setTeamBody] = useState(teamTemplate.bodyHtml);
  const [confirmSubject, setConfirmSubject] = useState(confirmationTemplate.subject);
  const [confirmBody, setConfirmBody] = useState(confirmationTemplate.bodyHtml);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const subject = kind === "team" ? teamSubject : confirmSubject;
  const bodyHtml = kind === "team" ? teamBody : confirmBody;

  function setSubject(value: string) {
    if (kind === "team") setTeamSubject(value);
    else setConfirmSubject(value);
  }

  function setBodyHtml(value: string) {
    if (kind === "team") setTeamBody(value);
    else setConfirmBody(value);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setSaved(false);
    setError("");
    const response = await fetch(templateEndpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, subject, bodyHtml }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.message || "Template could not be saved.");
      return;
    }
    setSaved(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(false), 2400);
    router.refresh();
  }

  return (
    <>
      <div className="method-grid template-kind-grid">
        {kinds.map((item) => (
          <button
            className={`method-card template-kind${kind === item.id ? " is-active" : ""}`}
            type="button"
            key={item.id}
            onClick={() => {
              setKind(item.id);
              setSaved(false);
              setError("");
            }}
          >
            <span className="method-copy">
              <strong>{item.name}</strong>
              <span>{item.description}</span>
            </span>
          </button>
        ))}
      </div>

      <form className="config-preview-layout template-layout" onSubmit={save}>
        <section className="card panel stack">
          <div className="field">
            Available placeholders
            <div className="placeholders">
              {placeholders.map((name) => (
                <code key={name}>{`{{${name}}}`}</code>
              ))}
            </div>
            <span className="hint">Submitted values are escaped before they are placed in the email.</span>
          </div>

          <label className="field">
            Subject
            <input value={subject} maxLength={200} onChange={(event) => setSubject(event.target.value)} />
          </label>

          <label className="field">
            HTML body
            <textarea value={bodyHtml} onChange={(event) => setBodyHtml(event.target.value)} />
          </label>

          {error && <p className="alert alert-error">{error}</p>}

          <div className="actions">
            <button className={`btn${saved ? " is-success" : ""}`} type="submit" disabled={busy}>
              {saved ? (
                <span className="btn-success-label">
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Success, template saved
                </span>
              ) : busy ? (
                "Saving…"
              ) : (
                "Save template"
              )}
            </button>
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {saved ? "Success, template saved" : ""}
          </span>
        </section>

        <section className="card panel template-preview">
          <h2>{kind === "team" ? "Team email preview" : "Confirmation preview"}</h2>
          <p className="muted">
            {kind === "team"
              ? "Preview of the email sent to the team."
              : "Preview of the email sent to the applicant after they submit."}
          </p>
          <div className="preview-subject">
            <span>Subject</span>
            <strong>{renderTemplate(subject, sample, false)}</strong>
          </div>
          <EmailPreviewFrame subject={subject} bodyHtml={bodyHtml} title="Email preview" sample={sample} />
        </section>
      </form>
    </>
  );
}
