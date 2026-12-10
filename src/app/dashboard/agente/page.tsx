import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import { requireDashboardUser } from "@/features/auth/dashboard-session";

export const metadata: Metadata = { title: "Panel de agente" };

export default async function AgentDashboard() {
  await requireDashboardUser("AGENT");

  return (
    <section className="dashboard-home">
      <h1>Panel de agente</h1>
      <section className="dashboard-module">
        <Building2 size={24} strokeWidth={1.5} aria-hidden="true" />
        <h2>Mis propiedades</h2>
        <p>La gestión de tus propiedades estará disponible en una próxima etapa.</p>
      </section>
    </section>
  );
}
