import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { propertyQuerySchema } from "@/features/properties/property.schema";
import { operationLabels, operations } from "@/features/properties/operation";
import { CurrencyPreference } from "@/features/properties/property-prices";
import { PropertyCard } from "@/features/public-portal/property-card";
import { listCategories } from "@/server/categories/category.service";
import { listPublicCities, listPublicProperties } from "@/server/properties/property.service";

export const metadata: Metadata = { title: "Propiedades en Bolivia" };

const PAGE_SIZE = 3;
const MAX_PAGE = 10000;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

export default async function CatalogPage({ searchParams }: PageProps<"/propiedades">) {
  const raw = await searchParams;
  const parsed = propertyQuerySchema.safeParse({
    search: first(raw.search),
    city: first(raw.city) || undefined,
    categoryId: first(raw.categoryId) || undefined,
    operationType: first(raw.operationType) || undefined,
    page: first(raw.page),
    limit: PAGE_SIZE,
  });

  if (!parsed.success) {
    return (
      <section className="wrap route-message">
        <h1>Filtros inválidos</h1>
        <p>Abre el catálogo para iniciar una nueva búsqueda.</p>
        <Link className="button" href="/propiedades">Abrir el catálogo</Link>
      </section>
    );
  }

  const query = parsed.data;
  const [{ items, pagination }, categories, cities] = await Promise.all([
    listPublicProperties(query, { titleOnly: true }),
    listCategories(),
    listPublicCities(),
  ]);
  const totalPages = Math.min(pagination.totalPages, MAX_PAGE);
  const selectedCity = cities.find((city) => city.toLocaleLowerCase("es-BO") === query.city?.toLocaleLowerCase("es-BO")) ?? query.city;
  const hasFilters = Boolean(query.search || query.city || query.categoryId || query.operationType);

  function pageHref(page: number) {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.city) params.set("city", query.city);
    if (query.categoryId) params.set("categoryId", query.categoryId);
    if (query.operationType) params.set("operationType", query.operationType);
    if (page > 1) params.set("page", String(page));
    return `/propiedades${params.size ? `?${params}` : ""}`;
  }

  return (
    <section className="wrap catalog">
      <header className="catalog-heading">
        <p className="eyebrow"><span className="bronze-line" /> Catálogo público</p>
        <h1>Propiedades en Bolivia</h1>
      </header>
      <Form action="/propiedades" className="filters operation-filters" key={pageHref(query.page)}>
        <div className="field">
          <label htmlFor="search">Título de la propiedad</label>
          <input id="search" name="search" type="search" defaultValue={query.search} maxLength={160} placeholder="Ej. Departamento con terraza" />
        </div>
        <div className="field">
          <label htmlFor="city">Ciudad</label>
          <select id="city" name="city" defaultValue={selectedCity ?? ""}>
            <option value="">Todas las ciudades</option>
            {selectedCity && !cities.includes(selectedCity) && <option value={selectedCity}>{selectedCity}</option>}
            {cities.map((city) => <option key={city}>{city}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="category">Categoría</label>
          <select id="category" name="categoryId" defaultValue={query.categoryId ?? ""}>
            <option value="">Todas las categorías</option>
            {query.categoryId && !categories.some(({ id }) => id === query.categoryId) &&
              <option value={query.categoryId}>Categoría no disponible</option>}
            {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="operation">Operación</label>
          <select id="operation" name="operationType" defaultValue={query.operationType ?? ""}>
            <option value="">Todas las operaciones</option>
            {operations.map((operation) => <option key={operation} value={operation}>{operationLabels[operation]}</option>)}
          </select>
        </div>
        <button className="button" type="submit"><Search size={17} aria-hidden="true" /> Buscar</button>
      </Form>
      <div className="results-heading">
        <h2>{pagination.total === 1 ? "1 propiedad" : `${pagination.total} propiedades`}</h2>
        <div className="catalog-result-actions">
          {hasFilters && <Link className="text-link" href="/propiedades">Limpiar filtros</Link>}
          <CurrencyPreference />
        </div>
      </div>
      {items.length ? (
        <div className="property-grid">
          {items.map((property) => <PropertyCard key={property.id} property={property} />)}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={27} strokeWidth={1.3} aria-hidden="true" />
          <h3>{pagination.total ? "Esta página está vacía" : "No hay propiedades disponibles"}</h3>
          <p>{pagination.total ? "Puedes regresar a la primera página de resultados." :
            hasFilters ? "Prueba con otro título, ciudad o categoría." : "Las propiedades aparecerán aquí cuando se publiquen."}</p>
          {pagination.total > 0 && <Link className="text-link" href={pageHref(1)}>Ir a la primera página</Link>}
        </div>
      )}
      {totalPages > 1 && query.page <= totalPages && (
        <nav className="pagination" aria-label="Paginación">
          {query.page > 1 && <Link className="button outline" href={pageHref(query.page - 1)}><ArrowLeft size={16} aria-hidden="true" /> Anterior</Link>}
          <span aria-current="page">Página {query.page} de {totalPages}</span>
          {query.page < totalPages && <Link className="button outline" href={pageHref(query.page + 1)}>Siguiente <ArrowRight size={16} aria-hidden="true" /></Link>}
        </nav>
      )}
    </section>
  );
}
