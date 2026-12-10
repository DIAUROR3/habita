import type { Metadata } from "next";
import type { PropertyStatus } from "@/generated/prisma/enums";
import { requireDashboardUser } from "@/features/auth/dashboard-session";
import { PrivatePropertyDashboard } from "@/features/properties/private-property-dashboard";
import { supervisorPath } from "@/features/properties/property-api";

export const metadata: Metadata = { title: "Panel de supervisor" };

const reviewStatuses: PropertyStatus[] = ["IN_REVIEW", "APPROVED", "RETURNED"];

export default async function SupervisorDashboard({ searchParams }: PageProps<"/dashboard/supervisor">) {
  await requireDashboardUser("SUPERVISOR");

  return (
    <section className="dashboard-home agent-page">
      <header className="agent-heading">
        <div>
          <h1>Revisión de propiedades</h1>
          <p>Consulta los envíos de los agentes y las decisiones registradas.</p>
        </div>
      </header>
      <PrivatePropertyDashboard basePath={supervisorPath} statuses={reviewStatuses} defaultStatus="IN_REVIEW" showAgent raw={await searchParams} />
    </section>
  );
}
