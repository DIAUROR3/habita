-- CreateEnum
CREATE TYPE "Role" AS ENUM ('AGENT', 'SUPERVISOR');

-- CreateEnum
CREATE TYPE "PropertyStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'RETURNED', 'APPROVED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "passwordHash" VARCHAR(255) NOT NULL,
    "role" "Role" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "properties" (
    "id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL,
    "imageUrl" TEXT,
    "city" VARCHAR(100) NOT NULL,
    "zone" VARCHAR(100) NOT NULL,
    "priceUsd" DECIMAL(14,2) NOT NULL,
    "exchangeRate" DECIMAL(12,6) NOT NULL,
    "priceBob" DECIMAL(14,2) NOT NULL,
    "exchangeRateAt" TIMESTAMP(3) NOT NULL,
    "status" "PropertyStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "agentId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_history" (
    "id" UUID NOT NULL,
    "previousStatus" "PropertyStatus",
    "newStatus" "PropertyStatus" NOT NULL,
    "observations" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "propertyId" UUID NOT NULL,
    "actorId" UUID NOT NULL,

    CONSTRAINT "review_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "properties_agentId_status_idx" ON "properties"("agentId", "status");

-- CreateIndex
CREATE INDEX "properties_status_publishedAt_idx" ON "properties"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "properties_categoryId_idx" ON "properties"("categoryId");

-- CreateIndex
CREATE INDEX "properties_city_zone_idx" ON "properties"("city", "zone");

-- CreateIndex
CREATE INDEX "review_history_propertyId_createdAt_idx" ON "review_history"("propertyId", "createdAt");

-- CreateIndex
CREATE INDEX "review_history_actorId_idx" ON "review_history"("actorId");

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_history" ADD CONSTRAINT "review_history_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_history" ADD CONSTRAINT "review_history_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ==========================================
-- BUSINESS INTEGRITY CONSTRAINTS
-- ==========================================

ALTER TABLE "properties"
ADD CONSTRAINT "properties_price_usd_positive"
CHECK ("priceUsd" > 0);

ALTER TABLE "properties"
ADD CONSTRAINT "properties_price_bob_positive"
CHECK ("priceBob" > 0);

ALTER TABLE "properties"
ADD CONSTRAINT "properties_exchange_rate_positive"
CHECK ("exchangeRate" > 0);

ALTER TABLE "properties"
ADD CONSTRAINT "properties_currency_conversion_valid"
CHECK (
    "priceBob" = ROUND("priceUsd" * "exchangeRate", 2)
);

ALTER TABLE "properties"
ADD CONSTRAINT "properties_publication_status_valid"
CHECK (
    ("status" = 'APPROVED' AND "publishedAt" IS NOT NULL)
    OR
    ("status" <> 'APPROVED' AND "publishedAt" IS NULL)
);

ALTER TABLE "properties"
ADD CONSTRAINT "properties_required_text_valid"
CHECK (
    LENGTH(TRIM("title")) > 0
    AND LENGTH(TRIM("description")) > 0
    AND LENGTH(TRIM("city")) > 0
    AND LENGTH(TRIM("zone")) > 0
);

ALTER TABLE "properties"
ADD CONSTRAINT "properties_soft_delete_valid"
CHECK (
    "deletedAt" IS NULL OR "status" = 'DRAFT'
);

ALTER TABLE "review_history"
ADD CONSTRAINT "review_history_observations_required"
CHECK (
    "newStatus" <> 'RETURNED'
    OR (
        "observations" IS NOT NULL
        AND LENGTH(TRIM("observations")) > 0
    )
);

ALTER TABLE "review_history"
ADD CONSTRAINT "review_history_transition_valid"
CHECK (
    (
        "previousStatus" IS NULL
        AND "newStatus" = 'DRAFT'
    )
    OR (
        "previousStatus" IS NOT NULL
        AND (
            ("previousStatus" = 'DRAFT'
                AND "newStatus" = 'IN_REVIEW')
            OR
            ("previousStatus" = 'RETURNED'
                AND "newStatus" = 'IN_REVIEW')
            OR
            ("previousStatus" = 'IN_REVIEW'
                AND "newStatus" IN ('APPROVED', 'RETURNED'))
        )
    )
);