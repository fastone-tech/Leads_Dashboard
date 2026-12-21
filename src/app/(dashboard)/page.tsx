import LeadBoard from "@/components/LeadBoard";
import LeadOverview from "@/components/LeadOverview";
import { LeadSearchProvider } from "@/components/LeadSearch";
import { listLeads } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const leads = await listLeads();

  return (
    <LeadSearchProvider>
      <LeadOverview leads={leads} now={new Date().getTime()} />
      <LeadBoard leads={leads} />
    </LeadSearchProvider>
  );
}
