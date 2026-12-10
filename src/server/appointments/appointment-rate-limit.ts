import "server-only";

import { createHash } from "node:crypto";
import { AppError } from "@/server/http/errors";

const windowMs = 10 * 60_000;
let windowEnd = 0;
const attempts = new Map<string, number>();

function take(key: string, limit: number) {
  const now = Date.now();
  if (now >= windowEnd) {
    attempts.clear();
    windowEnd = now + windowMs;
  }
  const count = attempts.get(key) ?? 0;
  if (count >= limit) {
    throw new AppError(429, "APPOINTMENT_RATE_LIMIT", "Hay demasiadas solicitudes de visita. Intenta de nuevo en unos minutos");
  }
  attempts.set(key, count + 1);
}

export function limitPublicAppointment(propertyId?: string) {
  if (propertyId === undefined) take("public", 120);
  else take(`property:${propertyId}`, 40);
}

export function limitAppointmentContact(email: string, phone: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest("hex");
  take(`email:${hash(email)}`, 6);
  take(`phone:${hash(phone)}`, 6);
}
