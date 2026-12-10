import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AgentPropertyDetail } from "@/features/agent/property-detail";
import { requireDashboardUser } from "@/features/auth/dashboard-session";
import { propertyIdSchema } from "@/features/properties/property.schema";

export const metadata: Metadata = { title: "Detalle de propiedad" };

export default async function AgentPropertyPage({ params }: PageProps<"/dashboard/agente/[id]">) {
  await requireDashboardUser("AGENT");
  const { id } = await params;
  if (!propertyIdSchema.safeParse(id).success) notFound();
  return <AgentPropertyDetail key={id} id={id} />;
}
