import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { SignJWT } from "jose";
import { ABSOLUTE_SESSION_SECONDS, IDLE_SESSION_SECONDS } from "@/features/auth/session-policy";
import { createSessionToken, renewSessionToken, verifySessionToken } from "@/server/auth/session";

process.env.JWT_SECRET = randomBytes(32).toString("hex");

const userId = "00000000-0000-4000-8000-000000000001";
const start = 1_800_000_000;
const at = (offset: number) => new Date((start + offset) * 1000);

test("limita a 15 minutos de inactividad e impide renovar una sesión vencida", async () => {
  const { token, session } = await createSessionToken(userId, at(0));
  assert.equal(session.expiresAt, start + IDLE_SESSION_SECONDS);
  assert.equal((await verifySessionToken(token, at(IDLE_SESSION_SECONDS - 1)))?.userId, userId);
  assert.equal(await verifySessionToken(token, at(IDLE_SESSION_SECONDS)), null);
  assert.equal(renewSessionToken(session, at(IDLE_SESSION_SECONDS)), null);
});

test("renueva la inactividad sin extender la vigencia absoluta de ocho horas", async () => {
  const initial = await createSessionToken(userId, at(0));
  const first = await renewSessionToken(initial.session, at(840));
  assert.ok(first);
  assert.equal(first.session.expiresAt, start + 1740);
  assert.equal(first.session.startedAt, start);
  let renewed = first;
  for (let offset = 1680; offset < ABSOLUTE_SESSION_SECONDS; offset += 840) {
    const next = await renewSessionToken(renewed.session, at(offset));
    assert.ok(next);
    renewed = next;
  }
  assert.equal(renewed.session.expiresAt, start + ABSOLUTE_SESSION_SECONDS);
  assert.ok(await verifySessionToken(renewed.token, at(ABSOLUTE_SESSION_SECONDS - 1)));
  assert.equal(await verifySessionToken(renewed.token, at(ABSOLUTE_SESSION_SECONDS)), null);
  assert.equal(renewSessionToken(renewed.session, at(ABSOLUTE_SESSION_SECONDS)), null);
});

test("rechaza sesiones antiguas sin inicio absoluto y firmas alteradas", async () => {
  const old = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(userId)
    .setIssuer("habita").setAudience("habita-web").setIssuedAt(start).setExpirationTime(start + 900)
    .sign(new TextEncoder().encode(process.env.JWT_SECRET));
  assert.equal(await verifySessionToken(old, at(10)), null);
  const { token } = await createSessionToken(userId, at(0));
  const [header, payload, signature] = token.split(".");
  const changed = (signature.startsWith("A") ? "B" : "A") + signature.slice(1);
  assert.equal(await verifySessionToken(`${header}.${payload}.${changed}`, at(10)), null);
});
