import type { ReactNode } from "react";
import { AmenityIcon } from "@/features/properties/amenity-icon";
import type { Amenity, PrivateProperty } from "@/features/properties/property-api";

const numericFields = [
  { name: "surfaceM2", label: "Superficie (m²)", min: .01, max: 10_000_000, step: .01 },
  { name: "bedrooms", label: "Dormitorios", min: 0, max: 50, step: 1 },
  { name: "bathrooms", label: "Baños", min: 0, max: 50, step: 1 },
  { name: "parkingSpaces", label: "Estacionamientos", min: 0, max: 100, step: 1 },
] as const;

export const extraFieldNames = ["surfaceM2", "bedrooms", "bathrooms", "parkingSpaces", "referenceAddress", "latitude", "longitude"] as const;
export type ExtraFieldName = typeof extraFieldNames[number];

export function PropertyExtraFields({ property, land, errors, amenities, fallback }: {
  property?: PrivateProperty;
  land: boolean;
  errors: Partial<Record<ExtraFieldName | "amenityIds", string[]>>;
  amenities?: Amenity[];
  fallback: ReactNode;
}) {
  function attrs(name: ExtraFieldName) {
    return {
      id: name,
      name,
      defaultValue: property?.[name]?.toString() ?? "",
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
    };
  }

  function errorText(name: ExtraFieldName | "amenityIds") {
    return errors[name] && <p className="form-error" id={`${name}-error`}>{errors[name][0]}</p>;
  }

  return (
    <>
      <section className="agent-panel editor-main">
        <h2>Características y ubicación</h2>
        <p className="agent-note">Todos estos datos son opcionales.</p>
        <div className="editor-location">
          {numericFields.map(({ name, label, min, max, step }) => land && (name === "bedrooms" || name === "bathrooms") ? (
            <input key={name} type="hidden" name={name} value="" />
          ) : (
            <div className="field" key={name}>
              <label htmlFor={name}>{label}</label>
              <input {...attrs(name)} type="number" min={min} max={max} step={step} inputMode={step === 1 ? "numeric" : "decimal"} />
              {errorText(name)}
            </div>
          ))}
        </div>
        <div className="field">
          <label htmlFor="referenceAddress">Dirección comercial o referencial</label>
          <input {...attrs("referenceAddress")} maxLength={200} />
          {errorText("referenceAddress")}
        </div>
        <div className="editor-location">
          {(["latitude", "longitude"] as const).map((name) => (
            <div className="field" key={name}>
              <label htmlFor={name}>{name === "latitude" ? "Latitud" : "Longitud"}</label>
              <input {...attrs(name)} type="number" inputMode="decimal"
                min={name === "latitude" ? -90 : -180} max={name === "latitude" ? 90 : 180} step="0.000001" />
              {errorText(name)}
            </div>
          ))}
        </div>
        <p className="agent-note">Si ingresas coordenadas, completa ambos campos. La dirección y las coordenadas que guardes serán visibles cuando se publique el inmueble.</p>
      </section>
      <fieldset id="amenityIds" tabIndex={-1} className="agent-panel editor-main amenity-picker"
        aria-labelledby="amenity-picker-title" aria-describedby={errors.amenityIds ? "amenityIds-error" : undefined}>
        <h2 id="amenity-picker-title">Servicios y comodidades</h2>
        <p className="agent-note">Selecciona los servicios que puedes confirmar.</p>
        {amenities?.length ? (
          <div className="amenity-choices">
            {amenities.map(({ id, name, slug }) => (
              <label key={id} className="amenity-choice">
                <input type="checkbox" name="amenityIds" value={id} defaultChecked={property?.amenities.some(({ amenity }) => amenity.id === id)} />
                <AmenityIcon slug={slug} /> <span>{name}</span>
              </label>
            ))}
          </div>
        ) : amenities ? <p className="agent-note">El catálogo de servicios está vacío.</p> : fallback}
        {errorText("amenityIds")}
      </fieldset>
    </>
  );
}
