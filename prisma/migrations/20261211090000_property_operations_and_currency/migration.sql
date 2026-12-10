BEGIN;

CREATE TYPE "OperationType" AS ENUM ('SALE', 'RENT', 'ANTICRETICO');
CREATE TYPE "PropertyCurrency" AS ENUM ('USD', 'BOB');

ALTER TABLE "properties"
    ADD COLUMN "operationType" "OperationType" NOT NULL DEFAULT 'SALE',
    ADD COLUMN "originalCurrency" "PropertyCurrency" NOT NULL DEFAULT 'USD',
    ADD COLUMN "originalAmount" DECIMAL(14,2),
    ADD COLUMN "exchangeRateIsIllustrative" BOOLEAN NOT NULL DEFAULT false;

UPDATE "properties" SET "originalAmount" = "priceUsd";

-- Identificadores reservados por el seed inicial. Los importes y tasas históricos se conservan.
UPDATE "properties"
SET "exchangeRateIsIllustrative" = true
WHERE "exchangeRate" = 6.960000 AND "exchangeRateAt" = "createdAt" AND "id" IN (
    '10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000006',
    '10000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000008'
);

ALTER TABLE "properties"
    ALTER COLUMN "originalAmount" SET NOT NULL,
    DROP CONSTRAINT "properties_currency_conversion_valid",
    ADD CONSTRAINT "properties_original_amount_positive" CHECK ("originalAmount" > 0),
    ADD CONSTRAINT "properties_currency_conversion_valid" CHECK (
        ("originalCurrency" = 'USD' AND "priceUsd" = "originalAmount"
          AND "priceBob" = ROUND("originalAmount" * "exchangeRate", 2))
        OR
        ("originalCurrency" = 'BOB' AND "priceBob" = "originalAmount"
          AND "priceUsd" = ROUND("originalAmount"::numeric(40,18) / "exchangeRate", 2))
    );

CREATE INDEX "properties_status_operationType_publishedAt_idx"
    ON "properties" ("status", "operationType", "publishedAt");

COMMIT;
