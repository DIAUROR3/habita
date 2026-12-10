import assert from "node:assert/strict";
import { test } from "node:test";
import { commercialContactLinks, commercialProfileSchema } from "@/features/auth/commercial-profile";
import { propertyMap } from "@/features/properties/property-location";
import { updatePropertySchema } from "@/features/properties/property.schema";

test("admite datos opcionales, preserva cero y valida rangos numéricos", () => {
  const result = updatePropertySchema.parse({
    surfaceM2: "450.25", parkingSpaces: 0, bedrooms: null, referenceAddress: " Avenida   6 de Agosto ",
  });
  assert.equal(result.surfaceM2, "450.25");
  assert.equal(result.parkingSpaces, 0);
  assert.equal(result.bedrooms, null);
  assert.equal(result.referenceAddress, "Avenida 6 de Agosto");
  for (const invalid of [{ surfaceM2: 0 }, { bedrooms: -1 }, { bathrooms: 1.5 }, { parkingSpaces: 101 }, { surfaceM2: "2.333" }]) {
    assert.equal(updatePropertySchema.safeParse(invalid).success, false);
  }
});

test("exige dos coordenadas válidas o permite retirar ambas", () => {
  assert.equal(updatePropertySchema.safeParse({ latitude: 0, longitude: "0" }).success, true);
  assert.equal(updatePropertySchema.safeParse({ latitude: 91, longitude: 0 }).success, false);
  assert.equal(updatePropertySchema.safeParse({ latitude: 0, longitude: -181 }).success, false);
  assert.equal(updatePropertySchema.safeParse({ latitude: 0 }).success, false);
  assert.equal(updatePropertySchema.safeParse({ latitude: null, longitude: 0 }).success, false);
  assert.equal(updatePropertySchema.safeParse({ latitude: null, longitude: null }).success, true);
});

test("normaliza y deduplica IDs de servicios conservando el borrado explícito", () => {
  const id = "00000000-0000-4000-8000-0000000000ab";
  assert.deepEqual(updatePropertySchema.parse({ amenityIds: [id, id.toUpperCase()] }).amenityIds, [id]);
  assert.deepEqual(updatePropertySchema.parse({ amenityIds: [] }).amenityIds, []);
  assert.equal(updatePropertySchema.safeParse({ amenityIds: ["inexistente"] }).success, false);
});

test("normaliza teléfonos sin permitir campos de cuenta ni construir enlaces inseguros", () => {
  // Bloque 555-0100–0199 reservado para uso ficticio en Norteamérica.
  const phone = commercialProfileSchema.parse({ commercialPhone: "00 1 (202) 555-0142" }).commercialPhone;
  assert.equal(phone, "+12025550142");
  assert.deepEqual(commercialContactLinks(phone!), { call: "tel:+12025550142", whatsapp: "https://wa.me/12025550142" });
  assert.equal(commercialProfileSchema.parse({ commercialPhone: "  " }).commercialPhone, null);
  assert.equal(commercialProfileSchema.safeParse({ commercialPhone: "+591 1234" }).success, false);
  assert.equal(commercialProfileSchema.safeParse({ commercialPhone: null, role: "SUPERVISOR" }).success, false);
  assert.equal(commercialContactLinks("javascript:alert(1)"), null);
});

test("Maps codifica la ubicación referencial y utiliza coordenadas solo cuando hay un par", () => {
  const location = { city: "Santa Cruz & Centro", zone: "Zona 1 # Este", latitude: null, longitude: null };
  const approximate = propertyMap(location);
  assert.equal(approximate.exact, false);
  assert.equal(new URL(approximate.href).searchParams.get("query"), "Zona 1 # Este, Santa Cruz & Centro, Bolivia");
  const exact = propertyMap({ ...location, latitude: "-16.5", longitude: "-68.15" });
  assert.equal(exact.exact, true);
  assert.equal(new URL(exact.href).searchParams.get("query"), "-16.5,-68.15");
});
