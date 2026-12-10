import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AgentPropertyEditor } from "@/features/agent/property-editor";
import { requireDashboardUser } from "@/features/auth/dashboard-session";
import { propertyIdSchema } from "@/features/properties/property.schema";

export const metadata: Metadata = { title: "Editar propiedad" };

export default async function EditPropertyPage({ params }: PageProps<"/dashboard/agente/[id]/editar">) {
  await requireDashboardUser("AGENT");
  const { id } = await params;
  if (!propertyIdSchema.safeParse(id).success) notFound();
  return <AgentPropertyEditor key={id} id={id} />;
}
