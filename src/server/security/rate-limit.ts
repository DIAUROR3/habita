import "server-only";

import { AppError } from "@/server/http/errors";

type RateLimitEntry = {
  attempts: number;
  expiresAt: number;
};

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_ENTRIES = 10_000;

const attempts = new Map<string, RateLimitEntry>();

export function checkLoginRateLimit(key: string): void {
  const now = Date.now();

  const current = attempts.get(key);

  if (current && current.expiresAt > now) {
    if (current.attempts >= MAX_ATTEMPTS) {
      throw new AppError(
        429,
        "TOO_MANY_ATTEMPTS",
        "Demasiados intentos. Intenta nuevamente más tarde",
      );
    }

    current.attempts += 1;
    return;
  }

  if (attempts.size >= MAX_ENTRIES) {
    for (const [entryKey, entry] of attempts) {
      if (entry.expiresAt <= now) {
        attempts.delete(entryKey);
      }
    }
  }

  if (!current && attempts.size >= MAX_ENTRIES) {
    throw new AppError(
      429,
      "TOO_MANY_REQUESTS",
      "Servicio temporalmente ocupado",
    );
  }

  attempts.set(key, {
    attempts: 1,
    expiresAt: now + WINDOW_MS,
  });
}

export function clearLoginRateLimit(key: string): void {
  attempts.delete(key);
}