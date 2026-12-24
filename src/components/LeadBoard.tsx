"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatDate } from "@/lib/format";
import type { Lead, LeadStatus, NotificationLog } from "@/lib/types";
import RoundedSelect from "./RoundedSelect";
import SubmissionDrawer from "./SubmissionDrawer";
import { useLeadSearch } from "./LeadSearch";

const columns: Array<{ status: LeadStatus; title: string; hint: string }> = [
  { status: "new", title: "New", hint: "Waiting for first contact" },
  { status: "contacted", title: "Contacted", hint: "Conversation in progress" },
  { status: "closed", title: "Closed", hint: "Completed" },
];

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dubai",
  }).format(date);
}

type DragState = {
  id: string;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
};

type PressState = {
  id: string;
  x: number;
  y: number;
  pointerId: number;
  touch: boolean;
  card: HTMLElement;
  timer?: number;
};

function columnAt(x: number, y: number): LeadStatus | null {
  const element = document.elementFromPoint(x, y);
  const column = element?.closest<HTMLElement>("[data-column]");
  const status = column?.dataset.column;
  if (status === "new" || status === "contacted" || status === "closed") return status;
  return null;
}

function CardSummary({ lead, title }: { lead: Lead; title?: React.ReactNode }) {
  return (
    <>
      <div className="lead-card-top">
        <span className={`lead-card-category category-${lead.status}`}>
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-9Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M8 10h8M8 14h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          {lead.accountType}
        </span>
        <span className="lead-card-platform">
          {lead.platform}
          <span aria-hidden="true"> · </span>
          <time dateTime={lead.createdAt}>{formatWhen(lead.createdAt)}</time>
        </span>
      </div>
      <h3>{title ?? `${lead.firstName} ${lead.lastName}`.trim()}</h3>
      <p className="lead-card-contact">
        {lead.email || "No email"}
        <span aria-hidden="true"> · </span>
        {lead.phone}
      </p>
      <p className="lead-card-summary">
        {lead.country}
        {lead.notes ? ` · ${lead.notes}` : ""}
      </p>
    </>
  );
}

function CardFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="lead-card-footer">
      <div className="lead-card-move">{children}</div>
    </div>
  );
}

function CardBody({ lead }: { lead: Lead }) {
  return (
    <>
      <CardSummary lead={lead} />
      <CardFooter>
        <span className={`lead-card-status tone-dot-${lead.status}`}>
          {columns.find((column) => column.status === lead.status)?.title}
        </span>
      </CardFooter>
    </>
  );
}

export default function LeadBoard({
  leads: initialLeads,
  logs,
  initialOpenId,
}: {
  leads: Lead[];
  logs: NotificationLog[];
  initialOpenId?: string;
}) {
  const router = useRouter();
  const [leads, setLeads] = useState(initialLeads);
  const [sourceLeads, setSourceLeads] = useState(initialLeads);
  if (sourceLeads !== initialLeads) {
    setSourceLeads(initialLeads);
    setLeads(initialLeads);
  }
  const [selectedId, setSelectedId] = useState<string | null>(
    initialOpenId && initialLeads.some((lead) => lead.id === initialOpenId) ? initialOpenId : null,
  );
  const { query } = useLeadSearch();
  const [moved, setMoved] = useState<Record<string, { status: LeadStatus; token: number }>>({});
  const [drag, setDrag] = useState<DragState | null>(null);
  const [over, setOver] = useState<LeadStatus | null>(null);
  const [error, setError] = useState("");
  const press = useRef<PressState | null>(null);
  const dragState = useRef<DragState | null>(null);
  const overState = useRef<LeadStatus | null>(null);
  const suppressClick = useRef(false);
  const moveLeadRef = useRef<(id: string, status: LeadStatus) => void>(() => {});

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return leads;
    return leads.filter((lead) =>
      [lead.firstName, lead.lastName, lead.email, lead.phone, lead.country, lead.accountType, lead.platform, lead.notes]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [leads, query]);

  async function moveLead(id: string, status: LeadStatus) {
    const current = leads.find((lead) => lead.id === id);
    if (!current || current.status === status) return;
    const previous = leads;
    setError("");
    setLeads((items) =>
      items.map((lead) => (lead.id === id ? { ...lead, status, updatedAt: new Date().toISOString() } : lead)),
    );

    try {
      const response = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "The lead could not be moved.");
      }
      const token = Date.now();
      setMoved((items) => ({ ...items, [id]: { status, token } }));
      window.setTimeout(() => {
        setMoved((items) => {
          if (items[id]?.token !== token) return items;
          const next = { ...items };
          delete next[id];
          return next;
        });
      }, 2400);
      router.refresh();
    } catch (moveError) {
      setLeads(previous);
      setError(moveError instanceof Error ? moveError.message : "The lead could not be moved.");
    }
  }

  useEffect(() => {
    moveLeadRef.current = moveLead;
  });

  useEffect(() => {
    function startDrag(origin: PressState, x: number, y: number) {
      const rect = origin.card.getBoundingClientRect();
      const next: DragState = {
        id: origin.id,
        x,
        y,
        offsetX: origin.x - rect.left,
        offsetY: origin.y - rect.top,
        width: rect.width,
        height: rect.height,
      };
      dragState.current = next;
      setDrag(next);
      const column = columnAt(x, y);
      overState.current = column;
      setOver(column);
      suppressClick.current = true;
      document.body.classList.add("lead-dragging");
    }

    function onMove(event: PointerEvent) {
      const origin = press.current;
      if (!origin || origin.pointerId !== event.pointerId) return;

      if (!dragState.current) {
        const distance = Math.hypot(event.clientX - origin.x, event.clientY - origin.y);
        if (origin.touch) {
          if (distance > 10 && origin.timer) {
            window.clearTimeout(origin.timer);
            origin.timer = undefined;
            press.current = null;
          }
          return;
        }
        if (distance < 5) return;
        startDrag(origin, event.clientX, event.clientY);
      }

      if (event.cancelable) event.preventDefault();
      const next = { ...dragState.current!, x: event.clientX, y: event.clientY };
      dragState.current = next;
      setDrag(next);
      const column = columnAt(event.clientX, event.clientY);
      if (column !== overState.current) {
        overState.current = column;
        setOver(column);
      }
    }

    function endDrag(event: PointerEvent, cancelled: boolean) {
      const origin = press.current;
      if (!origin || origin.pointerId !== event.pointerId) return;
      if (origin.timer) window.clearTimeout(origin.timer);
      const active = dragState.current;
      press.current = null;
      dragState.current = null;
      document.body.classList.remove("lead-dragging");

      if (active) {
        if (!cancelled) {
          const target = columnAt(event.clientX, event.clientY);
          if (target) moveLeadRef.current(active.id, target);
        }
        window.setTimeout(() => {
          suppressClick.current = false;
        }, 80);
      }

      overState.current = null;
      setDrag(null);
      setOver(null);
    }

    function onUp(event: PointerEvent) {
      endDrag(event, false);
    }

    function onCancel(event: PointerEvent) {
      endDrag(event, true);
    }

    function onTouchMove(event: TouchEvent) {
      if (dragState.current && event.cancelable) event.preventDefault();
    }

    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("touchmove", onTouchMove);
      document.body.classList.remove("lead-dragging");
    };
  }, []);

  function onPointerDown(id: string, event: React.PointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("select, button, .rounded-select")) return;
    const card = event.currentTarget;
    const origin: PressState = {
      id,
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
      touch: event.pointerType === "touch",
      card,
    };
    press.current = origin;

    if (origin.touch) {
      origin.timer = window.setTimeout(() => {
        if (press.current !== origin) return;
        const rect = card.getBoundingClientRect();
        const next: DragState = {
          id,
          x: origin.x,
          y: origin.y,
          offsetX: origin.x - rect.left,
          offsetY: origin.y - rect.top,
          width: rect.width,
          height: rect.height,
        };
        dragState.current = next;
        setDrag(next);
        suppressClick.current = true;
        document.body.classList.add("lead-dragging");
      }, 220);
    }
  }

  const draggedLead = drag ? leads.find((lead) => lead.id === drag.id) : null;
  const selectedLead = selectedId ? leads.find((lead) => lead.id === selectedId) ?? null : null;

  function closeDrawer() {
    setSelectedId(null);
    if (initialOpenId) router.replace("/");
  }

  return (
    <div className="board-wrap">
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      <div className={`board${drag ? " is-dragging" : ""}`}>
        {columns.map((column) => {
          const items = visible.filter((lead) => lead.status === column.status);
          return (
            <section
              key={column.status}
              className={`board-column column-${column.status}${over === column.status && drag ? " is-over" : ""}`}
              data-column={column.status}
              aria-label={`${column.title} leads`}
            >
              <header className="board-column-head">
                <div>
                  <h2>
                    <span className={`status-dot dot-${column.status}`} />
                    {column.title}
                    <span className="column-count">{items.length}</span>
                  </h2>
                  <p>{column.hint}</p>
                </div>
              </header>

              <div className="board-cards">
                {items.length === 0 && <p className="column-empty">No leads here</p>}
                {items.map((lead) => {
                  const lifted = drag?.id === lead.id;
                  return (
                    <article
                      key={lead.id}
                      className={`lead-card${lifted ? " is-source" : ""}`}
                      style={lifted ? { height: drag?.height } : undefined}
                      draggable={false}
                      onDragStart={(event) => event.preventDefault()}
                      onPointerDown={(event) => onPointerDown(lead.id, event)}
                      onClick={() => {
                        if (suppressClick.current) return;
                        setSelectedId(lead.id);
                      }}
                    >
                      <div className={lifted ? "lead-card-placeholder" : "lead-card-content"}>
                        <CardSummary
                          lead={lead}
                          title={
                            <button
                              type="button"
                              className="card-title"
                              onClick={(event) => {
                                event.stopPropagation();
                                if (suppressClick.current) return;
                                setSelectedId(lead.id);
                              }}
                            >
                              {`${lead.firstName} ${lead.lastName}`.trim()}
                            </button>
                          }
                        />
                        <CardFooter>
                          <RoundedSelect
                            value={lead.status}
                            label={`Status for ${`${lead.firstName} ${lead.lastName}`.trim()}`}
                            options={columns.map((item) => ({
                              value: item.status,
                              label: item.title,
                              dot: `dot-${item.status}`,
                            }))}
                            onChange={(status) => void moveLead(lead.id, status)}
                            success={
                              moved[lead.id]
                                ? `Success, moved to ${columns.find((column) => column.status === moved[lead.id].status)?.title}`
                                : null
                            }
                            successKey={moved[lead.id]?.token}
                          />
                        </CardFooter>
                      </div>
                    </article>
                  );
                })}
              </div>

              {drag && over === column.status && draggedLead && draggedLead.status !== column.status && (
                <div className="drop-slot" style={{ height: drag.height }} aria-hidden="true" />
              )}
            </section>
          );
        })}
      </div>

      {drag && draggedLead && (
        <div
          className="lead-card drag-ghost"
          style={{
            width: drag.width,
            transform: `translate3d(${drag.x - drag.offsetX}px, ${drag.y - drag.offsetY}px, 0) scale(1.03) rotate(1.5deg)`,
          }}
          aria-hidden="true"
        >
          <CardBody lead={draggedLead} />
        </div>
      )}

      {selectedLead && (
        <SubmissionDrawer
          title={`${selectedLead.firstName} ${selectedLead.lastName}`.trim()}
          status={selectedLead.status}
          statusId={selectedLead.id}
          statusEndpoint={`/api/admin/leads/${selectedLead.id}`}
          rows={[
            { label: "First name", value: selectedLead.firstName },
            { label: "Last name", value: selectedLead.lastName },
            {
              label: "Email",
              value: selectedLead.email || "No email",
              href: selectedLead.email ? `mailto:${selectedLead.email}` : undefined,
            },
            {
              label: "Phone",
              value: selectedLead.phone,
              href: `tel:${selectedLead.phone.replace(/[^\d+]/g, "")}`,
            },
            { label: "Country", value: selectedLead.country },
            { label: "Account type", value: selectedLead.accountType },
            { label: "Platform", value: selectedLead.platform },
            { label: "Notes", value: selectedLead.notes || "—" },
            { label: "Consent", value: selectedLead.consent ? "Agreed to be contacted" : "Not given" },
            { label: "Source", value: selectedLead.source },
            { label: "Received", value: `${formatDate(selectedLead.createdAt)} (Dubai time)` },
            { label: "Last updated", value: `${formatDate(selectedLead.updatedAt)} (Dubai time)` },
          ]}
          logs={logs.filter((log) => log.leadId === selectedLead.id)}
          onClose={closeDrawer}
          onStatusChange={(status) => {
            setLeads((items) =>
              items.map((lead) =>
                lead.id === selectedLead.id ? { ...lead, status, updatedAt: new Date().toISOString() } : lead,
              ),
            );
          }}
        />
      )}
    </div>
  );
}
