import FogmComBoard from "@/components/FogmComBoard";
import LeadOverview from "@/components/LeadOverview";
import { LeadSearchProvider } from "@/components/LeadSearch";
import { listFogmComInquiries, listSiteLogs } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function FogmComPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  const { open } = await searchParams;
  const [inquiries, logs] = await Promise.all([listFogmComInquiries(), listSiteLogs("fogm.com")]);

  return (
    <LeadSearchProvider>
      <LeadOverview
        leads={inquiries}
        now={new Date().getTime()}
        exportHref="/api/admin/fogm-com/export"
        exportFilenamePrefix="fogm-com-inquiries"
        searchPlaceholder="Search name, email, phone, topic, or message"
      />
      <FogmComBoard inquiries={inquiries} logs={logs} initialOpenId={open} />
    </LeadSearchProvider>
  );
}
