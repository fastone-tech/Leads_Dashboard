import Link from "next/link";
import { formatDate } from "@/lib/format";
import { listSiteLogs } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function FogmComConfigurationLogsPage() {
  const logs = await listSiteLogs("fogm.com");

  return (
    <section className="card">
      {logs.length === 0 ? (
        <div className="empty">No notifications have been attempted yet.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Channel</th>
                <th>Recipient</th>
                <th>Result</th>
                <th>Details</th>
                <th>Submission</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{formatDate(log.createdAt)}</td>
                  <td style={{ textTransform: "capitalize" }}>{log.channel}</td>
                  <td>{log.recipient || "—"}</td>
                  <td>
                    <span className={`badge badge-${log.status}`}>{log.status}</span>
                  </td>
                  <td>{log.error || "Delivered"}</td>
                  <td>{log.leadId ? <Link href={`/fogm-com?open=${log.leadId}`}>View submission</Link> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
