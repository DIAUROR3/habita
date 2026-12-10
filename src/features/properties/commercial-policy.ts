import type { OperationType } from "./operation";

// Política comercial de HABITA. Los importes están expresados en USD.
export const commercialPriceLimits = {
  SALE: { min: 1_000, max: 50_000_000 },
  RENT: { min: 20, max: 100_000 },
  ANTICRETICO: { min: 500, max: 5_000_000 },
} as const satisfies Record<OperationType, { min: number; max: number }>;

export const formatPriceLimit = new Intl.NumberFormat("es-BO");

export function commercialPriceMessage(operation: OperationType) {
  const { min, max } = commercialPriceLimits[operation];
  return `El equivalente debe estar entre USD ${formatPriceLimit.format(min)} y USD ${formatPriceLimit.format(max)}.`;
}
