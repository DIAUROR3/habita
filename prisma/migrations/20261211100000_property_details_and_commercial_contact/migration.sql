BEGIN;

ALTER TABLE "users"
    ADD COLUMN "commercialPhone" VARCHAR(16),
    ADD CONSTRAINT "users_commercial_phone_valid"
      CHECK ("commercialPhone" IS NULL OR ("role" = 'AGENT' AND "commercialPhone" ~ '^\+[1-9][0-9]{7,14}$'));

ALTER TABLE "properties"
    ADD COLUMN "surfaceM2" DECIMAL(10,2),
    ADD COLUMN "bedrooms" SMALLINT,
    ADD COLUMN "bathrooms" SMALLINT,
    ADD COLUMN "parkingSpaces" SMALLINT,
    ADD COLUMN "referenceAddress" VARCHAR(200),
    ADD COLUMN "latitude" DECIMAL(9,6),
    ADD COLUMN "longitude" DECIMAL(9,6),
    ADD CONSTRAINT "properties_surface_valid" CHECK ("surfaceM2" BETWEEN 0.01 AND 10000000),
    ADD CONSTRAINT "properties_bedrooms_valid" CHECK ("bedrooms" BETWEEN 0 AND 50),
    ADD CONSTRAINT "properties_bathrooms_valid" CHECK ("bathrooms" BETWEEN 0 AND 50),
    ADD CONSTRAINT "properties_parking_spaces_valid" CHECK ("parkingSpaces" BETWEEN 0 AND 100),
    ADD CONSTRAINT "properties_coordinates_valid" CHECK (
      ("latitude" IS NULL AND "longitude" IS NULL)
      OR ("latitude" IS NOT NULL AND "longitude" IS NOT NULL
        AND "latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180)
    );

CREATE TABLE "amenities" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(70) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    CONSTRAINT "amenities_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "amenities_slug_key" ON "amenities" ("slug");

CREATE TABLE "property_amenities" (
    "propertyId" UUID NOT NULL,
    "amenityId" UUID NOT NULL,
    CONSTRAINT "property_amenities_pkey" PRIMARY KEY ("propertyId", "amenityId"),
    CONSTRAINT "property_amenities_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "property_amenities_amenityId_fkey" FOREIGN KEY ("amenityId") REFERENCES "amenities" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "property_amenities_amenityId_idx" ON "property_amenities" ("amenityId");

INSERT INTO "amenities" ("id", "slug", "name") VALUES
    ('20000000-0000-4000-8000-000000000001', 'energia-electrica', 'Energía eléctrica'),
    ('20000000-0000-4000-8000-000000000002', 'agua-potable', 'Agua potable'),
    ('20000000-0000-4000-8000-000000000003', 'gas-domiciliario', 'Gas domiciliario'),
    ('20000000-0000-4000-8000-000000000004', 'alcantarillado', 'Alcantarillado'),
    ('20000000-0000-4000-8000-000000000005', 'internet', 'Internet'),
    ('20000000-0000-4000-8000-000000000006', 'estacionamiento', 'Estacionamiento'),
    ('20000000-0000-4000-8000-000000000007', 'seguridad', 'Seguridad'),
    ('20000000-0000-4000-8000-000000000008', 'ascensor', 'Ascensor'),
    ('20000000-0000-4000-8000-000000000009', 'areas-verdes', 'Áreas verdes'),
    ('20000000-0000-4000-8000-000000000010', 'terraza', 'Terraza'),
    ('20000000-0000-4000-8000-000000000011', 'lavanderia', 'Lavandería'),
    ('20000000-0000-4000-8000-000000000012', 'permite-mascotas', 'Permite mascotas');

COMMIT;
