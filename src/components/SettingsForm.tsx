"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  EXTRA_NOTIFICATION_METHODS,
  type ExtraNotificationMethod,
  type NotificationSettings,
  type NotificationTemplate,
  type TelegramFormTab,
  type TelegramTemplate,
} from "@/lib/types";
import NotificationPreview, {
  ChannelPreview,
  sampleAeCallbackLead,
  sampleFogmComCallback,
  sampleFogmComInquiry,
  sampleLead,
} from "./NotificationPreview";

type MethodId = "email" | ExtraNotificationMethod;

const leadTelegramPlaceholders = [
  "site",
  "form",
  "firstName",
  "lastName",
  "email",
  "phone",
  "country",
  "accountType",
  "platform",
  "notes",
  "source",
];

const leadCallbackTelegramPlaceholders = [
  "site",
  "form",
  "firstName",
  "lastName",
  "phone",
  "country",
  "accountType",
  "notes",
  "source",
];

const inquiryTelegramPlaceholders = [
  "site",
  "form",
  "name",
  "email",
  "phone",
  "country",
  "topic",
  "message",
  "formType",
  "source",
];

const inquiryCallbackTelegramPlaceholders = [
  "site",
  "form",
  "name",
  "phone",
  "country",
  "topic",
  "message",
  "formType",
  "source",
];

const methodMeta: Record<
  MethodId,
  { name: string; pending: string; fieldLabel: string; fieldHint: string; placeholder: string }
> = {
  email: {
    name: "Email",
    pending: "",
    fieldLabel: "",
    fieldHint: "",
    placeholder: "",
  },
  telegram: {
    name: "Telegram",
    pending: "A Telegram alert is sent to this chat ID when a new request arrives.",
    fieldLabel: "Chat ID",
    fieldHint: "Open the bot in Telegram, tap Start, then paste the numeric chat ID here.",
    placeholder: "123456789",
  },
  sms: {
    name: "SMS",
    pending: "SMS is switched on, but alerts are not connected yet so nothing is sent.",
    fieldLabel: "Phone number",
    fieldHint: "Saved for later. SMS alerts are not sent yet.",
    placeholder: "Optional until SMS is connected",
  },
  whatsapp: {
    name: "WhatsApp",
    pending: "WhatsApp is switched on, but alerts are not connected yet so nothing is sent.",
    fieldLabel: "Phone number",
    fieldHint: "Saved for later. WhatsApp alerts are not sent yet.",
    placeholder: "Optional until WhatsApp is connected",
  },
};

function MethodSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      className={`method-switch${checked ? " is-on" : ""}`}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onChange(!checked);
      }}
    >
      <span />
    </button>
  );
}

function MethodIcon({ id }: { id: MethodId }) {
  if (id === "email") {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M4.5 7.5 12 13l7.5-5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "telegram") {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M20.5 4.5 3.8 11.1c-.9.4-.9 1.6.1 1.9l4.2 1.3 1.6 4.8c.3.8 1.3.9 1.8.2l2.2-2.8 4.3 3.2c.7.5 1.7.1 1.9-.7l2.3-13.1c.2-1-.8-1.7-1.7-1.4Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7 4.5h10A2.5 2.5 0 0 1 19.5 7v7A2.5 2.5 0 0 1 17 16.5h-5.2L8 19.5v-3H7A2.5 2.5 0 0 1 4.5 14V7A2.5 2.5 0 0 1 7 4.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function SettingsForm({
  settings,
  smtpReady,
  telegramReady,
  template,
  telegramTemplate,
  settingsEndpoint = "/api/admin/settings",
  telegramTemplateEndpoint = "/api/admin/telegram-template",
  site = "fogm.ae",
}: {
  settings: NotificationSettings;
  smtpReady: boolean;
  telegramReady: boolean;
  template: NotificationTemplate;
  telegramTemplate: TelegramTemplate;
  settingsEndpoint?: string;
  telegramTemplateEndpoint?: string;
  site?: "fogm.ae" | "fogm.com";
}) {
  const sample = site === "fogm.com" ? sampleFogmComInquiry : sampleLead;
  const telegramTabs: Array<{ id: TelegramFormTab; label: string }> =
    site === "fogm.com"
      ? [
          { id: "primary", label: "Contact" },
          { id: "callback", label: "Call back" },
        ]
      : [
          { id: "primary", label: "Open an Account" },
          { id: "callback", label: "Call back" },
        ];
  const router = useRouter();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [emailEnabled, setEmailEnabled] = useState(settings.emailEnabled);
  const [telegramEnabled, setTelegramEnabled] = useState(settings.telegramEnabled);
  const [telegramChatId, setTelegramChatId] = useState(settings.telegramChatId);
  const [telegramPrimaryEnabled, setTelegramPrimaryEnabled] = useState(settings.telegramPrimaryEnabled);
  const [telegramCallbackEnabled, setTelegramCallbackEnabled] = useState(settings.telegramCallbackEnabled);
  const [telegramFormTab, setTelegramFormTab] = useState<TelegramFormTab>("primary");
  const [telegramBody, setTelegramBody] = useState(telegramTemplate.body);
  const [telegramCallbackBody, setTelegramCallbackBody] = useState(telegramTemplate.callbackBody);
  const [smsEnabled, setSmsEnabled] = useState(settings.smsEnabled);
  const [smsNumber, setSmsNumber] = useState(settings.smsNumber);
  const [whatsappEnabled, setWhatsappEnabled] = useState(settings.whatsappEnabled);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [addedMethods, setAddedMethods] = useState<ExtraNotificationMethod[]>(settings.addedMethods);
  const [fromName, setFromName] = useState(settings.fromName);
  const [fromEmail, setFromEmail] = useState(settings.fromEmail);
  const [recipients, setRecipients] = useState(settings.recipients.join("\n"));
  const [openMethod, setOpenMethod] = useState<MethodId | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!openMethod && !adding) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMethod(null);
        setAdding(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [openMethod, adding]);

  const recipientList = recipients
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  function snapshot(overrides: Partial<NotificationSettings> = {}) {
    return {
      emailEnabled,
      telegramEnabled,
      telegramChatId: telegramChatId.trim(),
      telegramPrimaryEnabled,
      telegramCallbackEnabled,
      smsEnabled,
      smsNumber: smsNumber.trim(),
      whatsappEnabled,
      whatsappNumber: whatsappNumber.trim(),
      addedMethods,
      fromName,
      fromEmail: fromEmail.trim(),
      recipients: recipientList,
      ...overrides,
    };
  }

  async function persist(next: ReturnType<typeof snapshot>) {
    const response = await fetch(settingsEndpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || "Settings could not be saved.");
    }
    router.refresh();
  }

  function enabledFor(method: MethodId) {
    if (method === "email") return emailEnabled;
    if (method === "telegram") return telegramEnabled;
    if (method === "sms") return smsEnabled;
    return whatsappEnabled;
  }

  function setEnabled(method: MethodId, next: boolean) {
    if (method === "email") setEmailEnabled(next);
    else if (method === "telegram") setTelegramEnabled(next);
    else if (method === "sms") setSmsEnabled(next);
    else setWhatsappEnabled(next);
  }

  async function toggleMethod(method: MethodId, next: boolean) {
    const previous = enabledFor(method);
    setEnabled(method, next);
    setError("");
    try {
      await persist(
        snapshot({
          emailEnabled: method === "email" ? next : emailEnabled,
          telegramEnabled: method === "telegram" ? next : telegramEnabled,
          smsEnabled: method === "sms" ? next : smsEnabled,
          whatsappEnabled: method === "whatsapp" ? next : whatsappEnabled,
        }),
      );
    } catch (saveError) {
      setEnabled(method, previous);
      setError(saveError instanceof Error ? saveError.message : "Settings could not be saved.");
    }
  }

  async function addMethod(method: ExtraNotificationMethod) {
    const next = EXTRA_NOTIFICATION_METHODS.filter((item) => item === method || addedMethods.includes(item));
    setAddedMethods(next);
    setAdding(false);
    setError("");
    try {
      await persist(snapshot({ addedMethods: next }));
      setOpenMethod(method);
    } catch (saveError) {
      setAddedMethods(addedMethods);
      setError(saveError instanceof Error ? saveError.message : "The method could not be added.");
    }
  }

  async function removeMethod(method: ExtraNotificationMethod) {
    const next = addedMethods.filter((item) => item !== method);
    setAddedMethods(next);
    setEnabled(method, false);
    setOpenMethod(null);
    setError("");
    try {
      await persist(
        snapshot({
          addedMethods: next,
          telegramEnabled: method === "telegram" ? false : telegramEnabled,
          smsEnabled: method === "sms" ? false : smsEnabled,
          whatsappEnabled: method === "whatsapp" ? false : whatsappEnabled,
        }),
      );
    } catch (saveError) {
      setAddedMethods(addedMethods);
      setError(saveError instanceof Error ? saveError.message : "The method could not be removed.");
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      await persist(snapshot());
      if (openMethod === "telegram") {
        const response = await fetch(telegramTemplateEndpoint, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: telegramBody, callbackBody: telegramCallbackBody }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.message || "Telegram message could not be saved.");
        }
        router.refresh();
      }
      setSaved(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setSaved(false), 2400);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Settings could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  function description(method: MethodId) {
    const name = methodMeta[method].name;
    if (method === "email") {
      return emailEnabled
        ? "Send a Gmail notification when a new request arrives."
        : "Email is off. Settings stay available, and no email is sent.";
    }
    if (method === "telegram") {
      if (!telegramEnabled) return "Telegram is off. Settings stay available, and no alert is sent.";
      if (!telegramReady) return "Telegram is on, but the bot token is not set on the server.";
      return telegramChatId.trim()
        ? "Send a Telegram notification when a new request arrives."
        : "Telegram is on. Add a chat ID so alerts can be delivered.";
    }
    return enabledFor(method)
      ? `${name} is on, but alerts are not connected yet.`
      : `${name} is off. Settings stay available, and no alert is sent.`;
  }

  const visibleMethods: MethodId[] = ["email", ...addedMethods];
  const availableMethods = EXTRA_NOTIFICATION_METHODS.filter((method) => !addedMethods.includes(method));
  const drawerOff = openMethod ? !enabledFor(openMethod) : false;
  const extraValue =
    openMethod === "telegram" ? telegramChatId : openMethod === "sms" ? smsNumber : whatsappNumber;
  const telegramSample =
    telegramFormTab === "callback" ? (site === "fogm.com" ? sampleFogmComCallback : sampleAeCallbackLead) : sample;
  const telegramPlaceholders =
    telegramFormTab === "callback"
      ? site === "fogm.com"
        ? inquiryCallbackTelegramPlaceholders
        : leadCallbackTelegramPlaceholders
      : site === "fogm.com"
        ? inquiryTelegramPlaceholders
        : leadTelegramPlaceholders;
  const telegramFormEnabled = telegramFormTab === "callback" ? telegramCallbackEnabled : telegramPrimaryEnabled;
  const telegramFormLabel = telegramTabs.find((tab) => tab.id === telegramFormTab)?.label || "this";

  async function toggleTelegramForm(next: boolean) {
    const previous = telegramFormEnabled;
    if (telegramFormTab === "callback") setTelegramCallbackEnabled(next);
    else setTelegramPrimaryEnabled(next);
    setError("");
    try {
      await persist(
        snapshot({
          telegramPrimaryEnabled: telegramFormTab === "primary" ? next : telegramPrimaryEnabled,
          telegramCallbackEnabled: telegramFormTab === "callback" ? next : telegramCallbackEnabled,
        }),
      );
    } catch (saveError) {
      if (telegramFormTab === "callback") setTelegramCallbackEnabled(previous);
      else setTelegramPrimaryEnabled(previous);
      setError(saveError instanceof Error ? saveError.message : "Settings could not be saved.");
    }
  }

  function setExtraValue(value: string) {
    if (openMethod === "telegram") setTelegramChatId(value);
    else if (openMethod === "sms") setSmsNumber(value);
    else if (openMethod === "whatsapp") setWhatsappNumber(value);
  }

  return (
    <>
      {!smtpReady && (
        <p className="alert alert-error">
          Gmail SMTP is not configured on the server. Submissions are still stored, and delivery attempts are
          recorded as failed until the Gmail account and app password for this site are set on the server.
        </p>
      )}

      {addedMethods.includes("telegram") && telegramEnabled && !telegramReady && (
        <p className="alert alert-error">
          Telegram is on, but TELEGRAM_BOT_TOKEN is not set on the server. Submissions are still stored, and
          Telegram attempts are recorded as failed until the bot token is added.
        </p>
      )}

      {error && !openMethod && !adding && <p className="alert alert-error">{error}</p>}

      <div className="method-grid">
        {visibleMethods.map((method) => (
          <article className={`method-card${enabledFor(method) ? "" : " is-off"}`} key={method}>
            <button className="method-card-main" type="button" onClick={() => setOpenMethod(method)}>
              <span className="method-icon">
                <MethodIcon id={method} />
              </span>
              <span className="method-copy">
                <strong>{methodMeta[method].name}</strong>
                <span>{description(method)}</span>
              </span>
            </button>
            <MethodSwitch
              checked={enabledFor(method)}
              label={`${enabledFor(method) ? "Turn off" : "Turn on"} ${methodMeta[method].name} notifications`}
              onChange={(next) => toggleMethod(method, next)}
            />
          </article>
        ))}

        {availableMethods.length > 0 && (
          <button className="method-card method-add" type="button" onClick={() => setAdding(true)}>
            <span className="method-add-inner">
              <span className="method-icon">+</span>
              <span className="method-copy">
                <strong>Add method</strong>
                <span>
                  Add {availableMethods.map((method) => methodMeta[method].name).join(", ")} if you need it.
                </span>
              </span>
            </span>
          </button>
        )}
      </div>

      {adding && (
        <div className="drawer-root">
          <button className="drawer-backdrop" type="button" aria-label="Close add method" onClick={() => setAdding(false)} />
          <aside className="method-drawer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <div className="drawer-head">
              <div>
                <h2 id={titleId}>Add method</h2>
                <p className="muted">Choose another way to announce new requests.</p>
              </div>
              <button ref={closeRef} className="drawer-close" type="button" onClick={() => setAdding(false)}>
                Close
              </button>
            </div>
            <div className="drawer-body stack">
              {availableMethods.map((method) => (
                <button className="method-choice" type="button" key={method} onClick={() => addMethod(method)}>
                  <span className="method-icon">
                    <MethodIcon id={method} />
                  </span>
                  <span className="method-copy">
                    <strong>{methodMeta[method].name}</strong>
                    <span>Add this method. It stays off until you turn it on.</span>
                  </span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {openMethod && (
        <div className="drawer-root">
          <button className="drawer-backdrop" type="button" aria-label="Close details" onClick={() => setOpenMethod(null)} />
          <aside
            className={`method-drawer${drawerOff ? " is-off" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <div className="drawer-head">
              <div>
                <h2 id={titleId}>{methodMeta[openMethod].name}</h2>
                <p className="muted">
                  {drawerOff ? "This method is off. You can still review and edit its settings." : "Preview and configuration"}
                </p>
              </div>
              <button ref={closeRef} className="drawer-close" type="button" onClick={() => setOpenMethod(null)}>
                Close
              </button>
            </div>

            <form className="drawer-body stack" onSubmit={save}>
              {openMethod === "email" ? (
                <NotificationPreview
                  template={template}
                  fromName={fromName}
                  recipients={recipientList}
                  emailEnabled={emailEnabled}
                  sample={sample}
                />
              ) : (
                <>
                  {openMethod === "telegram" && (
                    <div className="drawer-form-tabs" role="tablist" aria-label="Telegram form">
                      {telegramTabs.map((tab) => (
                        <button
                          key={tab.id}
                          className={`drawer-form-tab${telegramFormTab === tab.id ? " is-active" : ""}`}
                          type="button"
                          role="tab"
                          aria-selected={telegramFormTab === tab.id}
                          onClick={() => setTelegramFormTab(tab.id)}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <ChannelPreview
                    name={methodMeta[openMethod].name}
                    enabled={enabledFor(openMethod) && (openMethod !== "telegram" || telegramFormEnabled)}
                    pending={
                      openMethod === "telegram"
                        ? telegramReady
                          ? telegramFormEnabled
                            ? `A Telegram alert is sent to this chat ID when a new ${telegramFormLabel} request arrives.`
                            : `Telegram is on, but ${telegramFormLabel} alerts are turned off.`
                          : "Telegram is switched on, but the bot token is not set on the server so nothing is sent."
                        : methodMeta[openMethod].pending
                    }
                    sample={openMethod === "telegram" ? telegramSample : sample}
                    telegramTemplate={
                      openMethod === "telegram"
                        ? telegramFormTab === "callback"
                          ? telegramCallbackBody
                          : telegramBody
                        : undefined
                    }
                    onTelegramTemplateChange={
                      openMethod === "telegram"
                        ? telegramFormTab === "callback"
                          ? setTelegramCallbackBody
                          : setTelegramBody
                        : undefined
                    }
                    placeholders={openMethod === "telegram" ? telegramPlaceholders : undefined}
                  />
                  {openMethod === "telegram" && (
                    <div className="drawer-toggle">
                      <div>
                        <strong>Send {telegramFormLabel} alerts</strong>
                        <span>
                          {telegramFormEnabled
                            ? `Telegram is sent when a new ${telegramFormLabel} request arrives.`
                            : `${telegramFormLabel} requests will not send a Telegram alert.`}
                        </span>
                      </div>
                      <MethodSwitch
                        checked={telegramFormEnabled}
                        label={`${telegramFormEnabled ? "Turn off" : "Turn on"} ${telegramFormLabel} Telegram notifications`}
                        onChange={(next) => toggleTelegramForm(next)}
                      />
                    </div>
                  )}
                </>
              )}

              <div className="drawer-toggle">
                <div>
                  <strong>Send notifications</strong>
                  <span>{enabledFor(openMethod) ? "This method is on." : "This method is off and will not send."}</span>
                </div>
                <MethodSwitch
                  checked={enabledFor(openMethod)}
                  label={`${enabledFor(openMethod) ? "Turn off" : "Turn on"} ${methodMeta[openMethod].name} notifications`}
                  onChange={(next) => toggleMethod(openMethod, next)}
                />
              </div>

              {openMethod === "email" ? (
                <>
                  <label className="field">
                    Sender name
                    <input value={fromName} maxLength={80} onChange={(event) => setFromName(event.target.value)} />
                    <span className="hint">Shown as the name on notification emails.</span>
                  </label>
                  <label className="field">
                    Sending email
                    <input
                      type="email"
                      value={fromEmail}
                      maxLength={254}
                      onChange={(event) => setFromEmail(event.target.value)}
                      placeholder="Leave blank to use the Gmail account on the server"
                    />
                    <span className="hint">
                      Address these emails are sent from. Use the Gmail account for this site, or a verified alias on that account.
                    </span>
                  </label>
                  <label className="field">
                    Recipients
                    <textarea
                      className="recipients-input"
                      value={recipients}
                      onChange={(event) => setRecipients(event.target.value)}
                    />
                    <span className="hint">One email address per line. Up to 10 recipients.</span>
                  </label>
                </>
              ) : (
                <label className="field">
                  {methodMeta[openMethod].fieldLabel}
                  <input
                    value={extraValue}
                    maxLength={80}
                    onChange={(event) => setExtraValue(event.target.value)}
                    placeholder={methodMeta[openMethod].placeholder}
                  />
                  <span className="hint">{methodMeta[openMethod].fieldHint}</span>
                </label>
              )}

              {error && <p className="alert alert-error">{error}</p>}

              <div className="actions">
                <button className={`btn${saved ? " is-success" : ""}`} type="submit" disabled={busy}>
                  {saved ? (
                    <span className="btn-success-label">
                      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Success, settings saved
                    </span>
                  ) : busy ? (
                    "Saving…"
                  ) : (
                    "Save settings"
                  )}
                </button>
                {openMethod !== "email" && (
                  <button className="btn btn-secondary" type="button" onClick={() => removeMethod(openMethod)}>
                    Remove method
                  </button>
                )}
              </div>
              <span className="sr-only" role="status" aria-live="polite">
                {saved ? "Success, settings saved" : ""}
              </span>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
