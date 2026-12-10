"use client";

import { useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { PropertyStatus } from "@/generated/prisma/enums";
import type { PropertyQuery } from "@/features/properties/property.schema";
import { requestData, statusLabels, type PropertyList } from "./property-api";
import { operationLabels } from "./operation";
import { PropertyPrices } from "./property-prices";
import { RequestError, StatusBadge, usePropertyRevision } from "./property-feedback";
import { usePropertyResource } from "./use-property-resource";

function loadTotals(statuses: PropertyStatus[], signal: AbortSignal) {
  return Promise.all(statuses.map(async (status) => {
    const { pagination } = await requestData<PropertyList>(`/api/properties?status=${status}&limit=1`, { signal });
    return { status, total: pagination.total };
  }));
}

export function PropertyIndicators({ basePath, statuses, active }: { basePath: string; statuses: PropertyStatus[]; active?: PropertyStatus }) {
  const load = useCallback((signal: AbortSignal) => loadTotals(statuses, signal), [statuses]);
  const { data, error, pending, retry } = usePropertyResource(load, usePropertyRevision());
  return (
    <section className="agent-overview" aria-label="Resumen por estado">
      {pending && <p role="status">Consultando indicadores…</p>}
      {error !== undefined && <RequestError error={error} retry={retry} />}
      {data && (
        <ul className="agent-indicators">
          {data.map(({ status, total }) => (
            <li key={status}>
              <Link href={`${basePath}?status=${status}`} aria-current={active === status ? "true" : undefined}>
                <span>{statusLabels[status]}</span>
                <strong>{total}</strong>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function PrivatePropertyList({ query, basePath, defaultStatus, showAgent }: {
  query: PropertyQuery;
  basePath: string;
  defaultStatus?: PropertyStatus;
  showAgent?: boolean;
}) {
  const params = new URLSearchParams({ page: String(query.page), limit: String(query.limit) });
  if (query.search) params.set("search", query.search);
  if (query.status) params.set("status", query.status);
  const path = `/api/properties?${params}`;
  const load = useCallback((signal: AbortSignal) => requestData<PropertyList>(path, { signal }), [path]);
  const { data, error, pending, retry } = usePropertyResource(load, usePropertyRevision());

  function pageHref(page: number) {
    const navigation = new URLSearchParams(params);
    navigation.delete("limit");
    if (!query.status && defaultStatus) navigation.set("status", "ALL");
    if (page === 1) navigation.delete("page");
    else navigation.set("page", String(page));
    return navigation.size ? `${basePath}?${navigation}` : basePath;
  }

  if (pending) return <p className="agent-table-state" role="status">Cargando propiedades…</p>;
  if (!data) return <RequestError error={error} retry={retry} />;

  const { items, pagination } = data;
  const totalPages = Math.min(pagination.totalPages, 10000);

  return (
    <>
      <div className="agent-results">
        <p>{pagination.total} {pagination.total === 1 ? "propiedad" : "propiedades"}</p>
        {(query.search || query.status !== defaultStatus) && <Link className="text-link" href={basePath}>Limpiar filtros</Link>}
      </div>
      {items.length ? (
        <ul className="agent-property-list">
          {items.map((property) => (
            <li key={property.id} className="agent-property-row">
              <div>
                <Link className="agent-property-title" href={`${basePath}/${property.id}`}>
                  {property.title} <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
                <p>{operationLabels[property.operationType]} · {property.category.name} · {property.zone}, {property.city}</p>
                {showAgent && <p>Agente: {property.agent.name}</p>}
              </div>
              <StatusBadge status={property.status} />
              <div className="agent-list-price">
                <PropertyPrices priceUsd={property.priceUsd} priceBob={property.priceBob} operationType={property.operationType} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="agent-table-state">
          <p>{pagination.total ? "No hay resultados en esta página." :
            query.search ? "No hay propiedades que coincidan con la búsqueda." : "No hay propiedades en esta vista."}</p>
          {pagination.total > 0 && <Link className="text-link" href={pageHref(1)}>Ir a la primera página</Link>}
        </div>
      )}
      {totalPages > 1 && query.page <= totalPages && (
        <nav className="pagination" aria-label="Paginación de mis propiedades">
          {query.page > 1 && <Link className="button outline" href={pageHref(query.page - 1)}><ArrowLeft size={16} aria-hidden="true" /> Anterior</Link>}
          <span aria-current="page">Página {query.page} de {totalPages}</span>
          {query.page < totalPages && <Link className="button outline" href={pageHref(query.page + 1)}>Siguiente <ArrowRight size={16} aria-hidden="true" /></Link>}
        </nav>
      )}
    </>
  );
}
