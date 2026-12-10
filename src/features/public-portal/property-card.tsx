import Link from "next/link";
import { ArrowUpRight, MapPin, Ruler, BedDouble, Bath } from "lucide-react";
import type { listPublicCatalogProperties } from "@/server/properties/property.service";
import { operationLabels } from "@/features/properties/operation";
import { PropertyPrices } from "@/features/properties/property-prices";
import { demoPropertyPhoto } from "./demo-photos";
import { PropertyPhoto } from "./property-photo";

type PublicProperty = Awaited<ReturnType<typeof listPublicCatalogProperties>>["items"][number];

export function PropertyCard({ property }: { property: PublicProperty }) {
  return (
    <article className="property-card">
      <Link href={`/propiedades/${property.id}`} className="card-link" aria-labelledby={`property-title-${property.id}`}>
        <PropertyPhoto source={property.imageUrl} title={property.title} demo={demoPropertyPhoto(property)} />
        <div className="card-content">
          <p className="eyebrow">{operationLabels[property.operationType]} · {property.category.name}</p>
          <h3 id={`property-title-${property.id}`} className="card-title">
            {property.title}
            <ArrowUpRight size={19} aria-hidden="true" />
          </h3>
          <p className="location"><MapPin size={15} aria-hidden="true" /> {property.zone}, {property.city}</p>
          {(property.surfaceM2 || property.bedrooms !== null || property.bathrooms !== null) && (
            <ul className="card-metrics" aria-label="Características declaradas">
              {property.surfaceM2 && <li><Ruler size={15} aria-hidden="true" />{Number(property.surfaceM2).toLocaleString("es-BO")} m²</li>}
              {property.bedrooms !== null && <li><BedDouble size={15} aria-hidden="true" />{property.bedrooms} dorm.</li>}
              {property.bathrooms !== null && <li><Bath size={15} aria-hidden="true" />{property.bathrooms} baños</li>}
            </ul>
          )}
          <PropertyPrices priceUsd={property.priceUsd.toString()} priceBob={property.priceBob.toString()} operationType={property.operationType} />
        </div>
      </Link>
    </article>
  );
}
