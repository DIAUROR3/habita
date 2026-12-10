import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";
import { ABSOLUTE_SESSION_SECONDS, sessionExpiry, type SessionTiming } from "@/features/auth/session-policy";

export const SESSION_COOKIE_NAME = "habita_session";

const JWT_ISSUER = "habita";
const JWT_AUDIENCE = "habita-web";
const userIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Session = { userId: string; startedAt: number; expiresAt: number };

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters");
  }

  return new TextEncoder().encode(secret);
}

const epochSeconds = (date = new Date()) => Math.floor(date.getTime() / 1000);

async function signSession(userId: string, startedAt: number, now: number) {
  const expiresAt = sessionExpiry(startedAt, now);
  const token = await new SignJWT({ startedAt })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(userId)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(expiresAt)
    .sign(getSecret());

  return { token, session: { userId, startedAt, expiresAt } };
}

export function createSessionToken(userId: string, date = new Date()) {
  const now = epochSeconds(date);
  return signSession(userId, now, now);
}

export function renewSessionToken(session: Session, date = new Date()) {
  const now = epochSeconds(date);
  if (now >= session.expiresAt) return null;
  return signSession(session.userId, session.startedAt, now);
}

export async function verifySessionToken(token: string, date = new Date()): Promise<Session | null> {
  const secret = getSecret();

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      requiredClaims: ["sub", "iat", "exp", "startedAt"],
      currentDate: date,
    });

    const { sub, startedAt, iat, exp } = payload;
    if (
      typeof sub !== "string" || !userIdPattern.test(sub) ||
      typeof startedAt !== "number" || !Number.isSafeInteger(startedAt) ||
      typeof iat !== "number" || !Number.isSafeInteger(iat) ||
      startedAt > iat || iat > epochSeconds(date) ||
      exp !== sessionExpiry(startedAt, iat)
    ) return null;

    return { userId: sub, startedAt, expiresAt: exp };
  } catch {
    return null;
  }
}

export const getSession = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return token ? verifySessionToken(token) : null;
});

export async function getSessionUserId() {
  return (await getSession())?.userId ?? null;
}

export function sessionTiming(session: Session): SessionTiming {
  return {
    expiresAt: session.expiresAt * 1000,
    absoluteExpiresAt: (session.startedAt + ABSOLUTE_SESSION_SECONDS) * 1000,
    serverTime: Date.now(),
  };
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
