import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { listPublicProperties } from "@/server/properties/property.service";
import { PropertyPhoto } from "./property-photo";

type PublicProperty = Awaited<ReturnType<typeof listPublicProperties>>["items"][number];

const formatAmount = new Intl.NumberFormat("es-BO", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function PropertyPrices({ priceUsd, priceBob }: Pick<PublicProperty, "priceUsd" | "priceBob">) {
  return (
    <div className="prices">
      <strong>USD {formatAmount.format(priceUsd.toNumber())}</strong>
      <span>BOB {formatAmount.format(priceBob.toNumber())}</span>
    </div>
  );
}

export function PropertyCard({ property }: { property: PublicProperty }) {
  return (
    <article className="property-card">
      <PropertyPhoto source={property.imageUrl} title={property.title} />
      <div className="card-content">
        <p className="eyebrow">{property.category.name}</p>
        <h3>
          <Link href={`/propiedades/${property.id}`} className="card-link">
            {property.title}
            <ArrowUpRight size={19} aria-hidden="true" />
          </Link>
        </h3>
        <p className="location"><MapPin size={15} aria-hidden="true" /> {property.zone}, {property.city}</p>
        <PropertyPrices priceUsd={property.priceUsd} priceBob={property.priceBob} />
      </div>
    </article>
  );
}
