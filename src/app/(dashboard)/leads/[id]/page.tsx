import Link from "next/link";
import { notFound } from "next/navigation";
import StatusForm from "@/components/StatusForm";
import { formatDate } from "@/lib/format";
import { getLead, listLogs } from "@/lib/store";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const lead = await getLead(id);
  if (!lead) notFound();

  const logs = (await listLogs()).filter((log) => log.leadId === lead.id);

  const rows: Array<[string, string]> = [
    ["First name", lead.firstName],
    ["Last name", lead.lastName],
    ["Email", lead.email],
    ["Phone", lead.phone],
    ["Country", lead.country],
    ["Account type", lead.accountType],
    ["Platform", lead.platform],
    ["Notes", lead.notes || "—"],
    ["Consent", lead.consent ? "Agreed to be contacted" : "Not given"],
    ["Source", lead.source],
    ["Received", `${formatDate(lead.createdAt)} (Dubai time)`],
    ["Last updated", `${formatDate(lead.updatedAt)} (Dubai time)`],
  ];

  return (
    <>
      <Link href="/" className="back">
        ← Back to leads 
      </Link>
      <div className="page-head">
        <div>
          <h1>
            {lead.firstName} {lead.lastName}
          </h1>
          <p>
            <span className={`badge badge-${lead.status}`}>{lead.status}</span>
          </p>
        </div>
      </div>

      <div className="detail-grid">
        <section className="card">
          <dl className="detail-list">
            {rows.map(([label, value]) => (
              <div key={label} style={{ display: "contents" }}>
                <dt>{label}</dt>
                <dd>
                  {label === "Email" ? (
                    <a href={`mailto:${lead.email}`}>{value}</a>
                  ) : label === "Phone" ? (
                    <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`}>{value}</a>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="stack">
          <section className="card panel">
            <h2>Follow-up</h2>
            <StatusForm id={lead.id} status={lead.status} />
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
      </div>
    </>
  );
}
