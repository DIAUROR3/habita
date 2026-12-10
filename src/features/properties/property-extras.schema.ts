import { z } from "zod";
import { propertyTextSchema } from "./property-text";

function optionalDecimal(label: string, min: number, max: number, places: number) {
  const syntax = new RegExp(`^-?\\d+(?:\\.\\d{1,${places}})?$`);
  return z.union([z.number(), z.string()]).transform((value) => String(value).trim())
    .refine((value) => syntax.test(value) && Number(value) >= min && Number(value) <= max,
      `${label} debe estar entre ${min} y ${max}, con hasta ${places} decimales.`)
    .nullable().optional();
}

function optionalCount(label: string, max: number) {
  return z.union([z.number(), z.string()]).transform((value) => String(value).trim())
    .refine((value) => /^\d{1,3}$/.test(value) && Number(value) <= max,
      `${label} debe ser un número entero de 0 a ${max}.`)
    .transform(Number).nullable().optional();
}

export const propertyExtraFields = {
  surfaceM2: optionalDecimal("La superficie", 0.01, 10_000_000, 2),
  bedrooms: optionalCount("Dormitorios", 50),
  bathrooms: optionalCount("Baños", 50),
  parkingSpaces: optionalCount("Estacionamientos", 100),
  referenceAddress: propertyTextSchema("referenceAddress").nullable().optional(),
  latitude: optionalDecimal("La latitud", -90, 90, 6),
  longitude: optionalDecimal("La longitud", -180, 180, 6),
};

export const amenityIdsSchema = z.array(z.uuid("El identificador del servicio no es válido."))
  .max(50, "Selecciona hasta 50 servicios.")
  .transform((ids) => [...new Set(ids.map((id) => id.toLowerCase()))])
  .optional();

export function validateCoordinates(input: { latitude?: string | null; longitude?: string | null }, context: z.RefinementCtx) {
  const { latitude, longitude } = input;
  if ((latitude === undefined) !== (longitude === undefined) || (latitude === null) !== (longitude === null)) {
    context.addIssue({ code: "custom", path: ["latitude"], message: "Completa o borra ambas coordenadas juntas." });
  }
}

export type PropertyExtras = z.infer<z.ZodObject<typeof propertyExtraFields>>;
