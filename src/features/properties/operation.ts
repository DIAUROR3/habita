import { OperationType, PropertyCurrency } from "@/generated/prisma/enums";

export { OperationType, PropertyCurrency };

export const operationLabels = {
  SALE: "Venta",
  RENT: "Alquiler",
  ANTICRETICO: "Anticrético",
} satisfies Record<OperationType, string>;

export const operationPriceLabels = {
  SALE: "Precio de venta",
  RENT: "Alquiler mensual",
  ANTICRETICO: "Monto de anticrético",
} satisfies Record<OperationType, string>;

export const operations = Object.values(OperationType);
