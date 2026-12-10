import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { requireDashboardUser } from "@/features/auth/dashboard-session";
import { propertyQuerySchema } from "@/features/properties/property.schema";
import { agentPath, propertyStatuses, statusLabels } from "@/features/agent/property-api";
import { AgentIndicators, AgentPropertyList } from "@/features/agent/property-list";

export const metadata: Metadata = { title: "Mis propiedades" };

export default async function AgentDashboard({ searchParams }: PageProps<"/dashboard/agente">) {
  await requireDashboardUser("AGENT");
  const raw = await searchParams;
  const parsed = propertyQuerySchema.safeParse({
    search: raw.search,
    status: raw.status || undefined,
    page: raw.page,
    limit: 6,
  });
  const query = parsed.success ? parsed.data : null;

  return (
    <section className="dashboard-home agent-page">
      <header className="agent-heading">
        <h1>Mis propiedades</h1>
        <Link className="button" href={`${agentPath}/nueva`}><Plus size={18} aria-hidden="true" /> Nueva propiedad</Link>
      </header>
      <AgentIndicators />
      <section aria-labelledby="agent-list-title" className="agent-list-section">
        <h2 id="agent-list-title">Listado de propiedades</h2>
        <Form className="agent-filters" action={agentPath} key={`filters-${JSON.stringify(query)}`}>
          <div className="field">
            <label htmlFor="agent-search">Buscar por título, descripción o zona</label>
            <input id="agent-search" name="search" type="search" maxLength={160} defaultValue={query?.search} />
          </div>
          <div className="field">
            <label htmlFor="agent-status">Estado</label>
            <select id="agent-status" name="status" defaultValue={query?.status ?? ""}>
              <option value="">Todos los estados</option>
              {propertyStatuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
            </select>
          </div>
          <button className="button" type="submit"><Search size={17} aria-hidden="true" /> Buscar</button>
        </Form>
        {query ? <AgentPropertyList key={`results-${JSON.stringify(query)}`} query={query} /> : (
          <div className="agent-error"><p>Los filtros de la URL son inválidos.</p><Link className="text-link" href={agentPath}>Restablecer filtros</Link></div>
        )}
      </section>
    </section>
  );
}
