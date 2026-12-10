import { Prisma } from "@/generated/prisma/client";
import type { OperationType, PropertyCurrency } from "@/generated/prisma/enums";
import { commercialPriceLimits } from "@/features/properties/commercial-policy";

const ConversionDecimal = Prisma.Decimal.clone({ precision: 40 });

export function calculatePropertyAmounts(amount: Prisma.Decimal, currency: PropertyCurrency, rate: Prisma.Decimal) {
  const preciseAmount = new ConversionDecimal(amount);
  const round = (value: Prisma.Decimal) => value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

  return currency === "USD"
    ? { priceUsd: amount, priceBob: round(preciseAmount.mul(rate)) }
    : { priceUsd: round(preciseAmount.div(rate)), priceBob: amount };
}

export function isCommercialPrice(operation: OperationType, amount: Prisma.Decimal, currency: PropertyCurrency, rate: Prisma.Decimal) {
  const { min, max } = commercialPriceLimits[operation];
  // Compara con límites equivalentes sin redondear el precio a centavos antes de validar.
  if (currency === "USD") return amount.gte(min) && amount.lte(max);
  return amount.gte(rate.mul(min)) && amount.lte(rate.mul(max));
}
