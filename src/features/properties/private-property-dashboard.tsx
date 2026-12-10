import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import type { PropertyStatus } from "@/generated/prisma/enums";
import { propertyQuerySchema } from "./property.schema";
import { statusLabels } from "./property-api";
import { PrivatePropertyList, PropertyIndicators } from "./property-list";

export function PrivatePropertyDashboard({ basePath, statuses, defaultStatus, showAgent, raw }: {
  basePath: string;
  statuses: PropertyStatus[];
  defaultStatus?: PropertyStatus;
  showAgent?: boolean;
  raw: Record<string, string | string[] | undefined>;
}) {
  const parsed = propertyQuerySchema.safeParse({
    search: raw.search,
    status: raw.status === "ALL" ? undefined : raw.status || defaultStatus,
    page: raw.page,
    limit: 6,
  });
  const query = parsed.success && (!parsed.data.status || statuses.includes(parsed.data.status)) ? parsed.data : null;
  const allValue = defaultStatus ? "ALL" : "";

  return (
    <>
      <PropertyIndicators basePath={basePath} statuses={statuses} active={query?.status} />
      <section aria-labelledby="private-list-title" className="agent-list-section">
        <h2 id="private-list-title">Listado de propiedades</h2>
        <Form className="agent-filters" action={basePath} key={`filters-${JSON.stringify(query)}`}>
          <div className="field">
            <label htmlFor="private-search">Buscar por título, descripción o zona</label>
            <input id="private-search" name="search" type="search" maxLength={160} defaultValue={query?.search} />
          </div>
          <div className="field">
            <label htmlFor="private-status">Estado</label>
            <select id="private-status" name="status" defaultValue={query ? query.status ?? allValue : defaultStatus ?? allValue}>
              <option value={allValue}>Cualquier estado</option>
              {statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
            </select>
          </div>
          <button className="button" type="submit"><Search size={17} aria-hidden="true" /> Buscar</button>
        </Form>
        {query ? (
          <PrivatePropertyList key={`results-${JSON.stringify(query)}`} query={query} basePath={basePath} defaultStatus={defaultStatus} showAgent={showAgent} />
        ) : (
          <div className="agent-error"><p>Los filtros de la URL son inválidos.</p><Link className="text-link" href={basePath}>Restablecer filtros</Link></div>
        )}
      </section>
    </>
  );
}
