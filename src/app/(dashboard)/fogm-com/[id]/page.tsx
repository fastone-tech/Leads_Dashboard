import { notFound, redirect } from "next/navigation";
import { getFogmComInquiry } from "@/lib/store";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function FogmComDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const inquiry = await getFogmComInquiry(id);
  if (!inquiry) notFound();

  redirect(`/fogm-com?open=${inquiry.id}`);
}
