import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "@/generated/prisma/client";
import { calculatePropertyAmounts, isCommercialPrice } from "@/server/properties/property-pricing";

const decimal = (value: string) => new Prisma.Decimal(value);

test("conserva el origen y redondea ambas direcciones a dos decimales, mitad hacia arriba", () => {
  const usd = calculatePropertyAmounts(decimal("1000.01"), "USD", decimal("6.500000"));
  assert.equal(usd.priceUsd.toFixed(2), "1000.01");
  assert.equal(usd.priceBob.toFixed(2), "6500.07");

  const bob = calculatePropertyAmounts(decimal("320.02"), "BOB", decimal("4.000000"));
  assert.equal(bob.priceBob.toFixed(2), "320.02");
  assert.equal(bob.priceUsd.toFixed(2), "80.01");
});

test("aplica los límites de cada operación a su equivalente exacto en USD", () => {
  const rate = decimal("6.960000");
  const cases = [
    { operation: "SALE", minUsd: "1000", minBob: "6960", belowBob: "6959.99" },
    { operation: "RENT", minUsd: "20", minBob: "139.20", belowBob: "139.19" },
    { operation: "ANTICRETICO", minUsd: "500", minBob: "3480", belowBob: "3479.99" },
  ] as const;
  for (const { operation, minUsd, minBob, belowBob } of cases) {
    assert.equal(isCommercialPrice(operation, decimal(minUsd), "USD", rate), true);
    assert.equal(isCommercialPrice(operation, decimal(minBob), "BOB", rate), true);
    assert.equal(isCommercialPrice(operation, decimal(belowBob), "BOB", rate), false);
  }
  assert.equal(isCommercialPrice("RENT", decimal("696000.01"), "BOB", rate), false);
});
