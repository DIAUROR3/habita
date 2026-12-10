import assert from "node:assert/strict";
import { test } from "node:test";
import { commercialPriceLimits } from "@/features/properties/commercial-policy";
import { commercialPriceSchema, createPropertySchema, updatePropertySchema } from "@/features/properties/property.schema";
import { propertyTextLimits, propertyTextSchema } from "@/features/properties/property-text";

const property = {
  title: "  Casa   en  Ñuflo de Chávez  ",
  description: "  Frente al parque, a 2 cuadras de la Av. 6 de Agosto.\r\n\r\n  Cuenta con patio. ",
  city: "  Santa  Cruz de la Sierra ",
  zone: " U.V. 14 – 2.º anillo ",
  categoryId: "00000000-0000-4000-8000-000000000001",
  priceUsd: "1000.00",
};

test("normaliza una propiedad con tildes, abreviaturas, números y párrafos", () => {
  const result = createPropertySchema.parse(property);
  assert.equal(result.title, "Casa en Ñuflo de Chávez");
  assert.equal(result.city, "Santa Cruz de la Sierra");
  assert.equal(result.zone, "U.V. 14 – 2.º anillo");
  assert.equal(result.description, "Frente al parque, a 2 cuadras de la Av. 6 de Agosto.\n\nCuenta con patio.");
  assert.equal(propertyTextSchema("city").parse("Tari\u0301ja"), "Taríja");
  assert.equal(propertyTextSchema("zone").parse("A1"), "A1");
});

test("rechaza repeticiones, texto sin suficientes letras y caracteres de control", () => {
  for (const title of ["a a A a a a a a", "Casa aaaaaaaaaaaa en venta", "1234567890 !", "ab — 123456", "Casa en La\u0000 Paz", "Casa en La\u200b Paz"]) {
    assert.equal(createPropertySchema.safeParse({ ...property, title }).success, false, title);
  }
  assert.equal(updatePropertySchema.safeParse({ city: "ÑÑ" }).success, false);
  assert.equal(updatePropertySchema.safeParse({ description: "Primera frase válida.\t Segunda frase válida." }).success, false);
  assert.equal(updatePropertySchema.safeParse({ zone: "U.V. 14" }).success, true);
});

test("aplica mínimos y máximos inclusivos después de normalizar", () => {
  for (const field of ["title", "description", "city", "zone"] as const) {
    const { min, max } = propertyTextLimits[field];
    const schema = propertyTextSchema(field);
    const text = "Bolivia".repeat(Math.ceil((max + 1) / 7));
    for (const length of [min, max]) assert.equal(schema.safeParse(` ${text.slice(0, length)} `).success, true);
    for (const length of [min - 1, max + 1]) assert.equal(schema.safeParse(text.slice(0, length)).success, false);
  }
});

test("aplica los rangos de cada operación y usa venta en altas y actualizaciones", () => {
  for (const operation of ["SALE", "RENT", "ANTICRETICO"] as const) {
    const { min, max } = commercialPriceLimits[operation];
    const schema = commercialPriceSchema(operation);
    for (const price of [min.toFixed(2), max.toFixed(2)]) assert.equal(schema.safeParse(price).success, true);
    for (const price of [(min - 0.01).toFixed(2), (max + 0.01).toFixed(2), "-1000", "1e4", "1000.001", "NaN", "1,000"]) {
      assert.equal(schema.safeParse(price).success, false);
    }
  }
  assert.equal(createPropertySchema.safeParse({ ...property, priceUsd: "999.99" }).success, false);
  assert.equal(createPropertySchema.safeParse({ ...property, priceUsd: "50000000.01" }).success, false);
  const { priceUsd, ...rest } = property;
  assert.equal(createPropertySchema.safeParse({ ...rest, operationType: "RENT", originalCurrency: "BOB", originalAmount: "3000" }).success, true);
  assert.equal(createPropertySchema.safeParse({ ...rest, operationType: "ANTICRETICO", originalCurrency: "USD", originalAmount: "450" }).success, false);
  assert.equal(updatePropertySchema.safeParse({ originalCurrency: "BOB" }).success, false);
  assert.equal(updatePropertySchema.safeParse({ originalCurrency: "USD", originalAmount: priceUsd, priceUsd }).success, false);
  assert.equal(updatePropertySchema.safeParse({ originalCurrency: "USD", originalAmount: "1000", exchangeRate: "7.00" }).success, false);
  assert.equal(updatePropertySchema.safeParse({ priceBob: "9000" }).success, false);
});
