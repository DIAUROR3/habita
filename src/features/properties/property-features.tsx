import { ArrowUpRight, Bath, BedDouble, CarFront, Ruler } from "lucide-react";
import { AmenityIcon } from "./amenity-icon";
import type { PrivateProperty } from "./property-api";
import { propertyMap } from "./property-location";

type PropertyFeaturesData = Pick<PrivateProperty, "surfaceM2" | "bedrooms" | "bathrooms" | "parkingSpaces" |
  "referenceAddress" | "city" | "zone" | "latitude" | "longitude" | "amenities">;

const surfaceFormat = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 2 });

export function PropertyFeatures({ property }: { property: PropertyFeaturesData }) {
  const values = [
    { label: "Superficie", value: property.surfaceM2 === null ? null : `${surfaceFormat.format(Number(property.surfaceM2))} m²`, icon: Ruler },
    { label: "Dormitorios", value: property.bedrooms, icon: BedDouble },
    { label: "Baños", value: property.bathrooms, icon: Bath },
    { label: "Estacionamientos", value: property.parkingSpaces, icon: CarFront },
  ].filter(({ value }) => value !== null);
  const map = propertyMap(property);

  return (
    <div className="property-feature-sections">
      {values.length > 0 && (
        <section>
          <h2>Características</h2>
          <dl className="property-metrics">
            {values.map(({ label, value, icon: Icon }) => (
              <div key={label}>
                <Icon size={19} strokeWidth={1.65} aria-hidden="true" />
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section>
        <h2>Servicios y comodidades</h2>
        {property.amenities.length ? (
          <ul className="property-amenities">
            {property.amenities.map(({ amenity }) => (
              <li key={amenity.id}><AmenityIcon slug={amenity.slug} /> {amenity.name}</li>
            ))}
          </ul>
        ) : <p>El agente aún no ha declarado servicios ni comodidades.</p>}
      </section>
      <section>
        <h2>Ubicación</h2>
        <p>{property.zone}, {property.city}</p>
        {property.referenceAddress && <p>{property.referenceAddress}</p>}
        <p className="agent-note">{map.exact ? "Ubicación exacta según las coordenadas indicadas por el agente." :
          "Ubicación aproximada por ciudad y zona."}</p>
        <a className="text-link" href={map.href} target="_blank" rel="noopener noreferrer">
          Ver ubicación en Google Maps <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </section>
    </div>
  );
}
