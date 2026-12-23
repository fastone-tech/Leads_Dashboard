"use client";

import { useEffect, useId, useRef } from "react";
import { formatDate } from "@/lib/format";
import type { LeadStatus, NotificationLog } from "@/lib/types";
import StatusForm from "./StatusForm";

export type SubmissionRow = {
  label: string;
  value: string;
  href?: string;
};

export default function SubmissionDrawer({
  title,
  status,
  rows,
  logs,
  statusId,
  statusEndpoint,
  onClose,
  onStatusChange,
}: {
  title: string;
  status: LeadStatus;
  rows: SubmissionRow[];
  logs: NotificationLog[];
  statusId: string;
  statusEndpoint: string;
  onClose: () => void;
  onStatusChange: (status: LeadStatus) => void;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="drawer-root">
      <button className="drawer-backdrop" type="button" aria-label="Close submission" onClick={onClose} />
      <aside className="method-drawer submission-drawer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="drawer-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            <p className="muted">
              <span className={`badge badge-${status}`}>{status}</span>
            </p>
          </div>
          <button ref={closeRef} className="drawer-close" type="button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="drawer-body stack">
          <section className="card">
            <dl className="detail-list">
              {rows.map((row) => (
                <div key={row.label} style={{ display: "contents" }}>
                  <dt>{row.label}</dt>
                  <dd>{row.href ? <a href={row.href}>{row.value}</a> : row.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="card panel">
            <h2>Follow-up</h2>
            <StatusForm id={statusId} status={status} endpoint={statusEndpoint} onSaved={onStatusChange} />
          </section>

          <section className="card panel">
            <h2>Notifications</h2>
            {logs.length === 0 ? (
              <p className="muted">No delivery attempts recorded for this submission.</p>
            ) : (
              <div className="stack">
                {logs.map((log) => (
                  <div key={log.id}>
                    <span className={`badge badge-${log.status}`}>{log.status}</span>{" "}
                    <span>{log.recipient}</span>
                    <div className="sub muted">
                      {formatDate(log.createdAt)}
                      {log.error ? ` · ${log.error}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
