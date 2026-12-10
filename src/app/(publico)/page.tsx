import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Building2, House, KeyRound, Search } from "lucide-react";
import { PropertyCard } from "@/features/public-portal/property-card";
import { listFeaturedProperties } from "@/server/properties/property.service";

const operations = [
  { value: "SALE", label: "Venta", icon: House },
  { value: "RENT", label: "Alquiler", icon: KeyRound },
  { value: "ANTICRETICO", label: "Anticrético", icon: Building2 },
] as const;

async function FeaturedProperties() {
  await connection();
  const properties = await listFeaturedProperties().catch(() => null);

  if (!properties?.length) return (
    <div className="empty-state">
      <p>{properties ? "Las propiedades aparecerán aquí cuando se publiquen." : "Las propiedades destacadas no están disponibles en este momento."}</p>
      {!properties && <Link href="/propiedades" className="text-link">Abrir el catálogo</Link>}
    </div>
  );

  return <div className="property-grid">{properties.map((property) => <PropertyCard key={property.id} property={property} />)}</div>;
}

export default function Home() {
  return (
    <>
      <section className="wrap hero home-hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="hero-market">Bienes raíces en Bolivia</p>
          <h1 id="hero-title">Encuentra tu próximo lugar.</h1>
          <p className="hero-description">Compra, alquila o encuentra un anticrético. Explora propiedades con precios en dólares y bolivianos.</p>
          <form className="home-search" action="/propiedades">
            <div className="field">
              <label htmlFor="home-search">Buscar por título</label>
              <input id="home-search" name="search" type="search" maxLength={160} placeholder="Ej. Departamento" />
            </div>
            <button className="button" type="submit"><Search size={17} aria-hidden="true" /> Buscar</button>
          </form>
        </div>
        <figure className="hero-photo">
          <Image src="/images/portada.jpg" alt="Fachada de una casa contemporánea al atardecer" fill preload sizes="(max-width: 760px) 100vw, 60vw" />
          <figcaption>Fotografía ilustrativa</figcaption>
        </figure>
      </section>
      <nav aria-label="Operaciones inmobiliarias" className="wrap home-operations">
        {operations.map(({ value, label, icon: Icon }) => (
          <Link href={`/propiedades?operationType=${value}`} key={value}>
            <Icon size={23} strokeWidth={1.5} aria-hidden="true" />
            <span>{label}</span><ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        ))}
      </nav>
      <section className="wrap home-featured" aria-labelledby="featured-title">
        <header className="section-heading">
          <div><h2 id="featured-title">Propiedades destacadas</h2><p>Las publicaciones más recientes del catálogo.</p></div>
          <Link href="/propiedades" className="text-link">Ver todas las propiedades <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </header>
        <Suspense fallback={<p className="empty-state" role="status">Cargando propiedades…</p>}><FeaturedProperties /></Suspense>
      </section>
    </>
  );
}
