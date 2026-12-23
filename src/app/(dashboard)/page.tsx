import LeadBoard from "@/components/LeadBoard";
import LeadOverview from "@/components/LeadOverview";
import { LeadSearchProvider } from "@/components/LeadSearch";
import { listLeads, listSiteLogs } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  const { open } = await searchParams;
  const [leads, logs] = await Promise.all([listLeads(), listSiteLogs("fogm.ae")]);

  return (
    <LeadSearchProvider>
      <LeadOverview leads={leads} now={new Date().getTime()} />
      <LeadBoard leads={leads} logs={logs} initialOpenId={open} />
    </LeadSearchProvider>
  );
}
