BEGIN;

CREATE TYPE "AppointmentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "AppointmentModality" AS ENUM ('IN_PERSON', 'VIRTUAL');

CREATE TABLE "appointments" (
    "id" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "visitorName" VARCHAR(120) NOT NULL,
    "visitorPhone" VARCHAR(16) NOT NULL,
    "visitorEmail" VARCHAR(254) NOT NULL,
    "scheduledAt" TIMESTAMPTZ(3) NOT NULL,
    "modality" "AppointmentModality" NOT NULL,
    "message" VARCHAR(500),
    "status" "AppointmentStatus" NOT NULL DEFAULT 'PENDING',
    "consentAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "appointments_propertyId_fkey"
      FOREIGN KEY ("propertyId") REFERENCES "properties" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "appointments_time_valid" CHECK ("scheduledAt" > "consentAt")
);

CREATE INDEX "appointments_propertyId_status_scheduledAt_idx"
    ON "appointments" ("propertyId", "status", "scheduledAt");
CREATE INDEX "appointments_status_scheduledAt_idx" ON "appointments" ("status", "scheduledAt");

-- Cualquiera de los dos medios de contacto normalizados identifica un duplicado activo.
CREATE UNIQUE INDEX "appointments_active_email_slot_key"
    ON "appointments" ("propertyId", "scheduledAt", "visitorEmail")
    WHERE "status" IN ('PENDING', 'CONFIRMED');
CREATE UNIQUE INDEX "appointments_active_phone_slot_key"
    ON "appointments" ("propertyId", "scheduledAt", "visitorPhone")
    WHERE "status" IN ('PENDING', 'CONFIRMED');

COMMIT;
