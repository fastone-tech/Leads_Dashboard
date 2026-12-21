"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { LeadStatus } from "@/lib/types";
import RoundedSelect from "./RoundedSelect";

const labels: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  closed: "Closed",
};

export default function StatusForm({ id, status }: { id: string; status: LeadStatus }) {
  const router = useRouter();
  const [value, setValue] = useState<LeadStatus>(status);
  const [sourceStatus, setSourceStatus] = useState(status);
  if (sourceStatus !== status) {
    setSourceStatus(status);
    setValue(status);
  }
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<{ text: string; token: number } | null>(null);
  const [error, setError] = useState("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function save(next: LeadStatus) {
    if (next === value || busy) return;
    const previous = value;
    setValue(next);
    setBusy(true);
    setError("");
    setSuccess(null);

    try {
      const response = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Status could not be updated.");

      const token = Date.now();
      setSuccess({ text: `Success, moved to ${labels[next]}`, token });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setSuccess(null), 2400);
      router.refresh();
    } catch (saveError) {
      setValue(previous);
      setError(saveError instanceof Error ? saveError.message : "Status could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="field">
        Status
        <div className="status-row">
          <RoundedSelect
            value={value}
            label="Status"
            variant="pill"
            disabled={busy}
            success={success?.text}
            successKey={success?.token}
            options={[
              { value: "new", label: "New", dot: "dot-new" },
              { value: "contacted", label: "Contacted", dot: "dot-contacted" },
              { value: "closed", label: "Closed", dot: "dot-closed" },
            ]}
            onChange={(next) => void save(next)}
          />
        </div>
      </div>
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
