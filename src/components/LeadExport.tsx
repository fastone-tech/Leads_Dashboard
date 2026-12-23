"use client";

import { useEffect, useId, useRef, useState } from "react";
import RoundedSelect from "./RoundedSelect";

const formats = [
  { value: "csv", label: "CSV" },
  { value: "json", label: "JSON" },
  { value: "excel", label: "Excel" },
] as const;

type ExportFormat = (typeof formats)[number]["value"];

export default function LeadExport({
  href = "/api/admin/leads/export",
  filenamePrefix = "fogm-leads",
}: {
  href?: string;
  filenamePrefix?: string;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, busy]);

  async function download() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${href || "/api/admin/leads/export"}?format=${format}`);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "The leads could not be exported.");
      }
      const blob = await response.blob();
      const match = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = match?.[1] || `${filenamePrefix || "fogm-leads"}.${format === "excel" ? "xls" : format}`;
      link.click();
      URL.revokeObjectURL(url);
      setOpen(false);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "The leads could not be exported.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button className="btn btn-secondary export-btn" type="button" onClick={() => setOpen(true)}>
        Export
      </button>
      {open && (
        <div className="dialog-root">
          <button className="dialog-backdrop" type="button" aria-label="Close export" onClick={() => !busy && setOpen(false)} />
          <div className="dialog-card" role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <h2 id={titleId}>Export leads</h2>
            <p>Download every lead in the format you choose.</p>
            <div className="field">
              Format
              <RoundedSelect
                value={format}
                label="Export format"
                options={formats.map((item) => ({ value: item.value, label: item.label }))}
                onChange={setFormat}
              />
            </div>
            {error && (
              <p className="alert alert-error" role="alert">
                {error}
              </p>
            )}
            <div className="dialog-actions">
              <button ref={closeRef} className="btn btn-secondary" type="button" onClick={() => setOpen(false)} disabled={busy}>
                Cancel
              </button>
              <button className="btn" type="button" onClick={() => void download()} disabled={busy}>
                {busy ? "Exporting…" : "Download"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
