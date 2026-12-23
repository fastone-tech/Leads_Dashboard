import type { FogmComInquiry } from "./types";
import { EXPORT_FORMATS, type ExportFormat } from "./export-leads";

export { EXPORT_FORMATS, type ExportFormat };

const columns: Array<{ key: keyof FogmComInquiry; header: string }> = [
  { key: "id", header: "ID" },
  { key: "formType", header: "Form" },
  { key: "name", header: "Name" },
  { key: "email", header: "Email" },
  { key: "phone", header: "Phone" },
  { key: "country", header: "Country" },
  { key: "topic", header: "Topic" },
  { key: "message", header: "Message" },
  { key: "source", header: "Source" },
  { key: "status", header: "Status" },
  { key: "createdAt", header: "Received" },
  { key: "updatedAt", header: "Updated" },
];

function cell(inquiry: FogmComInquiry, key: keyof FogmComInquiry) {
  return String(inquiry[key] ?? "");
}

function csvEscape(value: string) {
  if (/[",\n\r]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function xmlEscape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function exportFogmComInquiries(inquiries: FogmComInquiry[], format: ExportFormat) {
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    return {
      body: JSON.stringify(inquiries, null, 2),
      contentType: "application/json; charset=utf-8",
      filename: `fogm-com-inquiries-${stamp}.json`,
    };
  }

  if (format === "excel") {
    const header = columns.map((column) => `<th>${xmlEscape(column.header)}</th>`).join("");
    const rows = inquiries
      .map(
        (inquiry) =>
          `<tr>${columns.map((column) => `<td>${xmlEscape(cell(inquiry, column.key))}</td>`).join("")}</tr>`,
      )
      .join("");
    return {
      body: `<html><head><meta charset="utf-8" /></head><body><table><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table></body></html>`,
      contentType: "application/vnd.ms-excel; charset=utf-8",
      filename: `fogm-com-inquiries-${stamp}.xls`,
    };
  }

  const lines = [
    columns.map((column) => csvEscape(column.header)).join(","),
    ...inquiries.map((inquiry) => columns.map((column) => csvEscape(cell(inquiry, column.key))).join(",")),
  ];
  return {
    body: lines.join("\r\n"),
    contentType: "text/csv; charset=utf-8",
    filename: `fogm-com-inquiries-${stamp}.csv`,
  };
}
