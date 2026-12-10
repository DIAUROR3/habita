export const IDLE_SESSION_SECONDS = 15 * 60;
export const ABSOLUTE_SESSION_SECONDS = 8 * 60 * 60;
export const SESSION_WARNING_SECONDS = 60;

export function sessionExpiry(startedAt: number, lastActivity: number) {
  return Math.min(startedAt + ABSOLUTE_SESSION_SECONDS, lastActivity + IDLE_SESSION_SECONDS);
}

export type SessionTiming = { expiresAt: number; absoluteExpiresAt: number; serverTime: number };
