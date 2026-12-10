import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { listPublicProperties } from "@/server/properties/property.service";
import { operationLabels } from "@/features/properties/operation";
import { PropertyPrices } from "@/features/properties/property-prices";
import { PropertyPhoto } from "./property-photo";

type PublicProperty = Awaited<ReturnType<typeof listPublicProperties>>["items"][number];

export function PropertyCard({ property }: { property: PublicProperty }) {
  return (
    <article className="property-card">
      <PropertyPhoto source={property.imageUrl} title={property.title} />
      <div className="card-content">
        <p className="eyebrow">{operationLabels[property.operationType]} · {property.category.name}</p>
        <h3>
          <Link href={`/propiedades/${property.id}`} className="card-link">
            {property.title}
            <ArrowUpRight size={19} aria-hidden="true" />
          </Link>
        </h3>
        <p className="location"><MapPin size={15} aria-hidden="true" /> {property.zone}, {property.city}</p>
        <PropertyPrices priceUsd={property.priceUsd.toString()} priceBob={property.priceBob.toString()} operationType={property.operationType} />
      </div>
    </article>
  );
}
