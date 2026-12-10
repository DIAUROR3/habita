import type { Metadata } from "next";
import { DashboardLink } from "@/features/auth/unsaved-navigation";
import { Plus } from "lucide-react";
import { requireDashboardUser } from "@/features/auth/dashboard-session";
import { agentPath, propertyStatuses } from "@/features/properties/property-api";
import { PrivatePropertyDashboard } from "@/features/properties/private-property-dashboard";

export const metadata: Metadata = { title: "Mis propiedades" };

export default async function AgentDashboard({ searchParams }: PageProps<"/dashboard/agente">) {
  await requireDashboardUser("AGENT");
  return (
    <section className="dashboard-home agent-page">
      <header className="agent-heading">
        <h1>Mis propiedades</h1>
        <DashboardLink documentNavigation className="button" href={`${agentPath}/nueva`}><Plus size={18} aria-hidden="true" /> Nueva propiedad</DashboardLink>
      </header>
      <PrivatePropertyDashboard basePath={agentPath} statuses={propertyStatuses} raw={await searchParams} />
    </section>
  );
}
