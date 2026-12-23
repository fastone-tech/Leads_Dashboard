import { notFound, redirect } from "next/navigation";
import { getLead } from "@/lib/store";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const lead = await getLead(id);
  if (!lead) notFound();

  redirect(`/?open=${lead.id}`);
}
