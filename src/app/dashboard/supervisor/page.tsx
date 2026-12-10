import type { Metadata } from "next";
import { ClipboardCheck } from "lucide-react";
import { requireDashboardUser } from "@/features/auth/dashboard-session";

export const metadata: Metadata = { title: "Panel de supervisor" };

export default async function SupervisorDashboard() {
  await requireDashboardUser("SUPERVISOR");

  return (
    <section className="dashboard-home">
      <h1>Panel de supervisor</h1>
      <section className="dashboard-module">
        <ClipboardCheck size={24} strokeWidth={1.5} aria-hidden="true" />
        <h2>Revisión de propiedades</h2>
        <p>La bandeja de propiedades enviadas a revisión estará disponible en una próxima etapa.</p>
      </section>
    </section>
  );
}
