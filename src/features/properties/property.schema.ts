import { z } from "zod";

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

export const createPropertySchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(3, "El título es demasiado corto")
    .max(160),

  description: z
    .string()
    .trim()
    .min(10, "La descripción es demasiado corta")
    .max(10000),

  city: z.string().trim().min(2).max(100),

  zone: z.string().trim().min(2).max(100),

  categoryId: z.uuid("Categoría inválida"),

  imageUrl: imageUrlSchema,

  priceUsd: z
    .string()
    .trim()
    .regex(
      /^\d{1,12}(\.\d{1,2})?$/,
      "Ingresa un precio válido con hasta dos decimales",
    )
    .refine(
      (value) => Number(value) > 0,
      "El precio debe ser mayor que cero",
    ),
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