import { z } from "zod";
import { commercialPriceLimits, formatPriceLimit, type Operation } from "./commercial-policy";
import { propertyTextSchema } from "./property-text";

const imageUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .url("La URL de la imagen no es válida")
  .refine(
    (value) => value.startsWith("https://"),
    "La imagen debe utilizar HTTPS",
  )
  .nullable()
  .optional();

export function commercialPriceSchema(operation: Operation) {
  const { min, max } = commercialPriceLimits[operation];
  return z.string()
    .trim()
    .regex(/^\d{1,12}(\.\d{1,2})?$/, "Ingresa un precio válido con hasta dos decimales.")
    .refine((value) => Number(value) >= min && Number(value) <= max,
      `El precio debe estar entre USD ${formatPriceLimit.format(min)} y USD ${formatPriceLimit.format(max)}.`);
}

export const createPropertySchema = z.strictObject({
  title: propertyTextSchema("title"),
  description: propertyTextSchema("description"),
  city: propertyTextSchema("city"),
  zone: propertyTextSchema("zone"),
  categoryId: z.uuid("Selecciona una categoría válida."),
  imageUrl: imageUrlSchema,
  priceUsd: commercialPriceSchema("sale"),
});

export const updatePropertySchema =
  createPropertySchema
    .partial()
    .refine(
      (value) => Object.keys(value).length > 0,
      "Debes proporcionar al menos un campo",
    );

export const propertyIdSchema = z.uuid();

export const propertyQuerySchema = z.object({
  search: z.string().trim().max(160).default(""),

  city: z.string().trim().max(100).optional(),

  categoryId: z.uuid().optional(),

  status: z
    .enum([
      "DRAFT",
      "IN_REVIEW",
      "RETURNED",
      "APPROVED",
    ])
    .optional(),

  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(10000)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(12),
});

export type CreatePropertyInput = z.infer<
  typeof createPropertySchema
>;

export type UpdatePropertyInput = z.infer<
  typeof updatePropertySchema
>;

export type PropertyQuery = z.infer<
  typeof propertyQuerySchema
>;