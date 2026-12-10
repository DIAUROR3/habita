import { z } from "zod";
import { commercialPriceLimits, commercialPriceMessage } from "./commercial-policy";
import { OperationType, PropertyCurrency } from "./operation";
import { amenityIdsSchema, propertyExtraFields, validateCoordinates } from "./property-extras.schema";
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

export const originalAmountSchema = z.string()
  .trim()
  .regex(/^\d{1,12}(\.\d{1,2})?$/, "Ingresa un monto válido con hasta dos decimales.")
  .refine((value) => Number(value) > 0, "El monto debe ser mayor que cero.");

export function commercialPriceSchema(operation: OperationType) {
  const { min, max } = commercialPriceLimits[operation];
  return originalAmountSchema.refine((amount) => Number(amount) >= min && Number(amount) <= max,
    commercialPriceMessage(operation));
}

const propertyFields = z.strictObject({
  title: propertyTextSchema("title"),
  description: propertyTextSchema("description"),
  city: propertyTextSchema("city"),
  zone: propertyTextSchema("zone"),
  categoryId: z.uuid("Selecciona una categoría válida."),
  imageUrl: imageUrlSchema,
  operationType: z.enum(OperationType).optional(),
  originalCurrency: z.enum(PropertyCurrency).optional(),
  originalAmount: originalAmountSchema.optional(),
  // Entrada compatible para clientes que registraban directamente un importe en USD.
  priceUsd: originalAmountSchema.optional(),
  ...propertyExtraFields,
  amenityIds: amenityIdsSchema,
});

type PriceFields = Pick<z.infer<typeof propertyFields>, "originalCurrency" | "originalAmount" | "priceUsd">;

function validatePriceFields(value: PriceFields, context: z.RefinementCtx, required: boolean) {
  const { originalCurrency, originalAmount, priceUsd } = value;
  const issue = (message: string) => context.addIssue({ code: "custom", path: ["originalAmount"], message });

  if (priceUsd !== undefined && (originalCurrency !== undefined || originalAmount !== undefined)) {
    issue("Envía un solo monto original con su moneda.");
  } else if ((originalCurrency === undefined) !== (originalAmount === undefined)) {
    issue("Indica el monto y la moneda de origen.");
  } else if (required && priceUsd === undefined && originalAmount === undefined) {
    issue("Ingresa el monto y la moneda de origen.");
  }
}

export const createPropertySchema = propertyFields.superRefine((value, context) => {
  validatePriceFields(value, context, true);
  validateCoordinates(value, context);
  const usd = value.priceUsd ?? (value.originalCurrency === "USD" ? value.originalAmount : undefined);
  const operation = value.operationType ?? "SALE";
  if (usd !== undefined && !commercialPriceSchema(operation).safeParse(usd).success) {
    context.addIssue({ code: "custom", path: [value.priceUsd === undefined ? "originalAmount" : "priceUsd"], message: commercialPriceMessage(operation) });
  }
});

export const updatePropertySchema = propertyFields.partial()
  .refine((value) => Object.keys(value).length > 0, "Debes proporcionar al menos un campo")
  .superRefine((value, context) => {
    validatePriceFields(value, context, false);
    validateCoordinates(value, context);
  });

export const propertyIdSchema = z.uuid();

export const propertyQuerySchema = z.object({
  search: z.string().trim().max(160).default(""),

  city: z.string().trim().max(100).optional(),

  categoryId: z.uuid().optional(),

  operationType: z.enum(OperationType).optional(),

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