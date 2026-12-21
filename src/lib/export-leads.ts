import type { Lead } from "./types";

export const EXPORT_FORMATS = ["csv", "json", "excel"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

const columns: Array<{ key: keyof Lead; header: string }> = [
  { key: "id", header: "ID" },
  { key: "firstName", header: "First name" },
  { key: "lastName", header: "Last name" },
  { key: "email", header: "Email" },
  { key: "phone", header: "Phone" },
  { key: "country", header: "Country" },
  { key: "accountType", header: "Account type" },
  { key: "platform", header: "Platform" },
  { key: "notes", header: "Notes" },
  { key: "consent", header: "Consent" },
  { key: "source", header: "Source" },
  { key: "status", header: "Status" },
  { key: "createdAt", header: "Received" },
  { key: "updatedAt", header: "Updated" },
];

function cell(lead: Lead, key: keyof Lead) {
  const value = lead[key];
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value ?? "");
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

export function exportLeads(leads: Lead[], format: ExportFormat) {
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    return {
      body: JSON.stringify(leads, null, 2),
      contentType: "application/json; charset=utf-8",
      filename: `fogm-leads-${stamp}.json`,
    };
  }

  if (format === "excel") {
    const header = columns.map((column) => `<Cell><Data ss:Type="String">${xmlEscape(column.header)}</Data></Cell>`).join("");
    const rows = leads
      .map((lead) => {
        const cells = columns
          .map((column) => `<Cell><Data ss:Type="String">${xmlEscape(cell(lead, column.key))}</Data></Cell>`)
          .join("");
        return `<Row>${cells}</Row>`;
      })
      .join("");
    const body = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Leads">
    <Table>
      <Row>${header}</Row>
      ${rows}
    </Table>
  </Worksheet>
</Workbook>`;
    return {
      body,
      contentType: "application/vnd.ms-excel; charset=utf-8",
      filename: `fogm-leads-${stamp}.xls`,
    };
  }

  const lines = [
    columns.map((column) => csvEscape(column.header)).join(","),
    ...leads.map((lead) => columns.map((column) => csvEscape(cell(lead, column.key))).join(",")),
  ];
  return {
    body: `\uFEFF${lines.join("\r\n")}`,
    contentType: "text/csv; charset=utf-8",
    filename: `fogm-leads-${stamp}.csv`,
  };
}
