"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatDate } from "@/lib/format";
import type { FogmComFormType, FogmComInquiry, LeadStatus, NotificationLog } from "@/lib/types";
import RoundedSelect from "./RoundedSelect";
import SubmissionDrawer from "./SubmissionDrawer";
import { useLeadSearch } from "./LeadSearch";

const columns: Array<{ status: LeadStatus; title: string; hint: string }> = [
  { status: "new", title: "New", hint: "Waiting for first contact" },
  { status: "contacted", title: "Contacted", hint: "Conversation in progress" },
  { status: "closed", title: "Closed", hint: "Completed" },
];

const formLabels: Record<FogmComFormType, string> = {
  contact: "Contact",
  callback: "Call back",
};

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

function CardSummary({ inquiry, title }: { inquiry: FogmComInquiry; title?: React.ReactNode }) {
  return (
    <>
      <div className="lead-card-top">
        <span className={`lead-card-category category-${inquiry.status}`}>{formLabels[inquiry.formType]}</span>
        <span className="lead-card-platform">
          {inquiry.topic || (inquiry.formType === "callback" ? "Call back" : "Contact")}
          <span aria-hidden="true"> · </span>
          <time dateTime={inquiry.createdAt}>{formatWhen(inquiry.createdAt)}</time>
        </span>
      </div>
      <h3>{title ?? inquiry.name}</h3>
      <p className="lead-card-contact">
        {inquiry.email || "No email"}
        <span aria-hidden="true"> · </span>
        {inquiry.phone || "No phone"}
      </p>
      <p className="lead-card-summary">
        {inquiry.country ? `${inquiry.country} · ` : ""}
        {inquiry.message}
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

function CardBody({ inquiry }: { inquiry: FogmComInquiry }) {
  return (
    <>
      <CardSummary inquiry={inquiry} />
      <CardFooter>
        <span className={`lead-card-status tone-dot-${inquiry.status}`}>
          {columns.find((column) => column.status === inquiry.status)?.title}
        </span>
      </CardFooter>
    </>
  );
}

export default function FogmComBoard({
  inquiries: initialInquiries,
  logs,
  initialOpenId,
}: {
  inquiries: FogmComInquiry[];
  logs: NotificationLog[];
  initialOpenId?: string;
}) {
  const router = useRouter();
  const [inquiries, setInquiries] = useState(initialInquiries);
  const [sourceInquiries, setSourceInquiries] = useState(initialInquiries);
  if (sourceInquiries !== initialInquiries) {
    setSourceInquiries(initialInquiries);
    setInquiries(initialInquiries);
  }
  const [selectedId, setSelectedId] = useState<string | null>(
    initialOpenId && initialInquiries.some((inquiry) => inquiry.id === initialOpenId) ? initialOpenId : null,
  );
  const { query } = useLeadSearch();
  const [formFilter, setFormFilter] = useState<"all" | FogmComFormType>("all");
  const [moved, setMoved] = useState<Record<string, { status: LeadStatus; token: number }>>({});
  const [drag, setDrag] = useState<DragState | null>(null);
  const [over, setOver] = useState<LeadStatus | null>(null);
  const [error, setError] = useState("");
  const press = useRef<PressState | null>(null);
  const dragState = useRef<DragState | null>(null);
  const overState = useRef<LeadStatus | null>(null);
  const suppressClick = useRef(false);
  const moveInquiryRef = useRef<(id: string, status: LeadStatus) => void>(() => {});

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return inquiries.filter((inquiry) => {
      if (formFilter !== "all" && inquiry.formType !== formFilter) return false;
      if (!needle) return true;
      return [inquiry.name, inquiry.email, inquiry.phone, inquiry.country, inquiry.topic, inquiry.message, inquiry.formType]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [formFilter, inquiries, query]);

  async function moveInquiry(id: string, status: LeadStatus) {
    const current = inquiries.find((inquiry) => inquiry.id === id);
    if (!current || current.status === status) return;
    const previous = inquiries;
    setError("");
    setInquiries((items) =>
      items.map((inquiry) => (inquiry.id === id ? { ...inquiry, status, updatedAt: new Date().toISOString() } : inquiry)),
    );

    try {
      const response = await fetch(`/api/admin/fogm-com/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "The inquiry could not be moved.");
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
      setInquiries(previous);
      setError(moveError instanceof Error ? moveError.message : "The inquiry could not be moved.");
    }
  }

  useEffect(() => {
    moveInquiryRef.current = moveInquiry;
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
          if (target) moveInquiryRef.current(active.id, target);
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

  const draggedInquiry = drag ? inquiries.find((inquiry) => inquiry.id === drag.id) : null;
  const selectedInquiry = selectedId ? inquiries.find((inquiry) => inquiry.id === selectedId) ?? null : null;

  function closeDrawer() {
    setSelectedId(null);
    if (initialOpenId) router.replace("/fogm-com");
  }

  return (
    <div className="board-wrap">
      <div className="form-filter" role="tablist" aria-label="FOGM.COM forms">
        {(
          [
            ["all", "All forms"],
            ["contact", "Contact"],
            ["callback", "Call back"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={formFilter === value}
            className={`form-filter-btn${formFilter === value ? " is-active" : ""}`}
            onClick={() => setFormFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      <div className={`board${drag ? " is-dragging" : ""}`}>
        {columns.map((column) => {
          const items = visible.filter((inquiry) => inquiry.status === column.status);
          return (
            <section
              key={column.status}
              className={`board-column column-${column.status}${over === column.status && drag ? " is-over" : ""}`}
              data-column={column.status}
              aria-label={`${column.title} inquiries`}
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
                {items.length === 0 && <p className="column-empty">No inquiries here</p>}
                {items.map((inquiry) => {
                  const lifted = drag?.id === inquiry.id;
                  return (
                    <article
                      key={inquiry.id}
                      className={`lead-card${lifted ? " is-source" : ""}`}
                      style={lifted ? { height: drag?.height } : undefined}
                      draggable={false}
                      onDragStart={(event) => event.preventDefault()}
                      onPointerDown={(event) => onPointerDown(inquiry.id, event)}
                      onClick={() => {
                        if (suppressClick.current) return;
                        setSelectedId(inquiry.id);
                      }}
                    >
                      <div className={lifted ? "lead-card-placeholder" : "lead-card-content"}>
                        <CardSummary
                          inquiry={inquiry}
                          title={
                            <button
                              type="button"
                              className="card-title"
                              onClick={(event) => {
                                event.stopPropagation();
                                if (suppressClick.current) return;
                                setSelectedId(inquiry.id);
                              }}
                            >
                              {inquiry.name}
                            </button>
                          }
                        />
                        <CardFooter>
                          <RoundedSelect
                            value={inquiry.status}
                            label={`Status for ${inquiry.name}`}
                            options={columns.map((item) => ({
                              value: item.status,
                              label: item.title,
                              dot: `dot-${item.status}`,
                            }))}
                            onChange={(status) => void moveInquiry(inquiry.id, status)}
                            success={
                              moved[inquiry.id]
                                ? `Success, moved to ${columns.find((column) => column.status === moved[inquiry.id].status)?.title}`
                                : null
                            }
                            successKey={moved[inquiry.id]?.token}
                          />
                        </CardFooter>
                      </div>
                    </article>
                  );
                })}
              </div>

              {drag && over === column.status && draggedInquiry && draggedInquiry.status !== column.status && (
                <div className="drop-slot" style={{ height: drag.height }} aria-hidden="true" />
              )}
            </section>
          );
        })}
      </div>

      {drag && draggedInquiry && (
        <div
          className="lead-card drag-ghost"
          style={{
            width: drag.width,
            transform: `translate3d(${drag.x - drag.offsetX}px, ${drag.y - drag.offsetY}px, 0) scale(1.03) rotate(1.5deg)`,
          }}
          aria-hidden="true"
        >
          <CardBody inquiry={draggedInquiry} />
        </div>
      )}

      {selectedInquiry && (
        <SubmissionDrawer
          title={selectedInquiry.name}
          status={selectedInquiry.status}
          statusId={selectedInquiry.id}
          statusEndpoint={`/api/admin/fogm-com/${selectedInquiry.id}`}
          rows={[
            { label: "Form", value: selectedInquiry.formType === "callback" ? "Call back" : "Contact" },
            { label: "Name", value: selectedInquiry.name },
            {
              label: "Email",
              value: selectedInquiry.email || "—",
              href: selectedInquiry.email ? `mailto:${selectedInquiry.email}` : undefined,
            },
            {
              label: "Phone",
              value: selectedInquiry.phone || "—",
              href: selectedInquiry.phone ? `tel:${selectedInquiry.phone.replace(/[^\d+]/g, "")}` : undefined,
            },
            { label: "Country", value: selectedInquiry.country || "—" },
            { label: "Topic", value: selectedInquiry.topic || "—" },
            { label: "Message", value: selectedInquiry.message || "—" },
            { label: "Source", value: selectedInquiry.source },
            { label: "Received", value: `${formatDate(selectedInquiry.createdAt)} (Dubai time)` },
            { label: "Last updated", value: `${formatDate(selectedInquiry.updatedAt)} (Dubai time)` },
          ]}
          logs={logs.filter((log) => log.leadId === selectedInquiry.id)}
          onClose={closeDrawer}
          onStatusChange={(status) => {
            setInquiries((items) =>
              items.map((inquiry) =>
                inquiry.id === selectedInquiry.id
                  ? { ...inquiry, status, updatedAt: new Date().toISOString() }
                  : inquiry,
              ),
            );
          }}
        />
      )}
    </div>
  );
}
