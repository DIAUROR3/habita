import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { readJson } from "@/server/http/request";
import { appointmentAvailability, appointmentInstant, appointmentLocalDate, appointmentSlots } from "@/features/appointments/appointment-policy";
import { appointmentActionSchema, appointmentRequestSchema, appointmentScheduleError } from "@/features/appointments/appointment.schema";
import { canTransition } from "@/features/appointments/appointment-transitions";

test("convierte turnos de La Paz a UTC y respeta la duración y los límites", () => {
  assert.equal(appointmentSlots.length, 18);
  assert.equal(appointmentSlots[0], "09:00");
  assert.equal(appointmentSlots.at(-1), "17:30");
  assert.equal(appointmentInstant("2027-01-02", "09:30")?.toISOString(), "2027-01-02T13:30:00.000Z");
  assert.equal(appointmentLocalDate(new Date("2027-01-02T02:00:00Z")), "2027-01-01");
  assert.equal(appointmentInstant("2027-02-30", "09:00"), null);
  const now = new Date("2027-01-01T13:00:00.000Z");
  assert.ok(appointmentScheduleError("2026-12-31", "09:00", now));
  assert.ok(appointmentScheduleError("2027-01-01", "09:00", now));
  assert.ok(appointmentScheduleError("2027-01-02", "09:15", now));
  assert.ok(appointmentScheduleError("2027-01-02", "18:00", now));
  assert.equal(appointmentScheduleError("2027-01-31", "09:00", now), null);
  assert.ok(appointmentScheduleError("2027-01-31", "09:30", now));
});

test("normaliza el contacto y exige consentimiento sin aceptar datos controlados por el servidor", () => {
  const input = {
    visitorName: " Visitante   de prueba ",
    visitorPhone: "00 1 (202) 555-0142",
    visitorEmail: "VISITA@example.invalid",
    date: "2027-01-02", time: "09:30", modality: "VIRTUAL", consent: true,
  };
  const result = appointmentRequestSchema.parse(input);
  assert.equal(result.visitorName, "Visitante de prueba");
  assert.equal(result.visitorPhone, "+12025550142");
  assert.equal(result.visitorEmail, "visita@example.invalid");
  assert.equal(appointmentRequestSchema.safeParse({ ...input, consent: false }).success, false);
  assert.equal(appointmentRequestSchema.safeParse({ ...input, status: "CONFIRMED" }).success, false);
  assert.equal(appointmentRequestSchema.safeParse({ ...input, message: "a".repeat(501) }).success, false);
});

test("permite únicamente las transiciones y los tiempos definidos", () => {
  const scheduled = new Date("2027-01-02T13:00:00Z");
  const oneMinuteBefore = new Date("2027-01-02T12:59:00Z");
  const halfHourAfter = new Date("2027-01-02T13:30:00Z");
  assert.equal(canTransition("confirm", "PENDING", scheduled, oneMinuteBefore), true);
  assert.equal(canTransition("confirm", "PENDING", scheduled, halfHourAfter), false);
  assert.equal(canTransition("complete", "CONFIRMED", scheduled, scheduled), false);
  assert.equal(canTransition("complete", "CONFIRMED", scheduled, halfHourAfter), true);
  assert.equal(canTransition("cancel", "CONFIRMED", scheduled, oneMinuteBefore), true);
  assert.equal(canTransition("reject", "PENDING", scheduled, halfHourAfter), true);
  assert.equal(canTransition("confirm", "CANCELLED", scheduled, oneMinuteBefore), false);
  assert.equal(appointmentActionSchema.safeParse({ action: "confirm", scheduledAt: scheduled }).success, false);
});

test("acota solicitudes JSON aunque lleguen sin Content-Length", async () => {
  const encoder = new TextEncoder();
  const schema = z.object({ message: z.string() });
  for (const maxBytes of [8192, undefined]) {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('{"message":"'));
        controller.enqueue(encoder.encode("a".repeat(maxBytes ?? 64 * 1024)));
        controller.enqueue(encoder.encode('"}'));
        controller.close();
      },
    });
    const init = { method: "POST", headers: { "Content-Type": "application/json" }, body, duplex: "half" };
    await assert.rejects(readJson(new Request("http://localhost", init), schema, maxBytes), { status: 413 });
  }
});

test("distingue los turnos pasados, superpuestos, disponibles y fuera de plazo", () => {
  const now = new Date("2027-01-01T13:30:00Z");
  const byTime = (date: string, confirmed: Date[]) => new Map(
    appointmentAvailability(date, now, confirmed).map(({ time, state }) => [time, state]),
  );
  const today = byTime("2027-01-01", [new Date("2027-01-01T14:15:00Z")]);
  assert.equal(today.get("09:30"), "past");
  assert.equal(today.get("10:00"), "occupied");
  assert.equal(today.get("10:30"), "occupied");
  assert.equal(today.get("11:00"), "available");
  assert.equal(byTime("2027-01-01", []).get("10:00"), "available");
  assert.equal(byTime("2027-01-31", []).get("10:00"), "outside");
});

test("rechaza nombres repetitivos o de control y conserva puntuación legítima", () => {
  const input = { visitorPhone: "+12025550142", visitorEmail: "visita@example.invalid",
    date: "2027-01-02", time: "09:30", modality: "VIRTUAL", consent: true };
  assert.equal(appointmentRequestSchema.parse({ ...input, visitorName: "  María-José   O’Connor " }).visitorName, "María-José O’Connor");
  for (const visitorName of ["AAAAA", "123456", "X", "Ana	Paz", "Ana123 Paz", "Anaaaaaaaaaaaaaa Paz"]) {
    assert.equal(appointmentRequestSchema.safeParse({ ...input, visitorName }).success, false);
  }
});
