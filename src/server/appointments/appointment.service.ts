import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { appointmentAvailability, appointmentDeadline, appointmentInstant, appointmentIntervalMs, appointmentLocalDate } from "@/features/appointments/appointment-policy";
import { appointmentScheduleError, type AppointmentAction, type AppointmentQuery, type AppointmentRequest } from "@/features/appointments/appointment.schema";
import { appointmentTransitions, canTransition } from "@/features/appointments/appointment-transitions";
import { prisma } from "@/server/db/prisma";
import { AppError } from "@/server/http/errors";

export const APPOINTMENTS_PER_PAGE = 8;

const bookable = { status: "APPROVED", deletedAt: null, publishedAt: { not: null } } satisfies Prisma.PropertyWhereInput;

function unavailableProperty() {
  return new AppError(404, "PROPERTY_NOT_FOUND", "La propiedad no está disponible para visitas");
}

function confirmedInRange(agentId: string, start: Date, end: Date): Prisma.AppointmentWhereInput {
  return {
    property: { agentId },
    status: "CONFIRMED",
    scheduledAt: {
      gt: new Date(start.getTime() - appointmentIntervalMs),
      lt: new Date(end.getTime() + appointmentIntervalMs),
    },
  };
}

async function lockAgent(tx: Prisma.TransactionClient, agentId: string) {
  const owner = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "users" WHERE "id" = ${agentId}::uuid AND "role" = 'AGENT' FOR NO KEY UPDATE
  `;
  return owner.length > 0;
}

async function assertSlotAvailable(tx: Prisma.TransactionClient, agentId: string, scheduledAt: Date) {
  const conflict = await tx.appointment.findFirst({
    where: confirmedInRange(agentId, scheduledAt, scheduledAt),
    select: { id: true },
  });
  if (conflict) throw new AppError(409, "APPOINTMENT_SLOT_CONFLICT", "Ese horario ya está ocupado. Elige otro turno.");
}

export async function getAppointmentAvailability(propertyId: string, date: string) {
  const now = new Date();
  if (date < appointmentLocalDate(now) || date > appointmentLocalDate(appointmentDeadline(now))) {
    throw new AppError(422, "INVALID_APPOINTMENT_DATE", "Elige una fecha dentro de los próximos 30 días");
  }
  const property = await prisma.property.findFirst({
    where: { id: propertyId, ...bookable }, select: { agentId: true },
  });
  if (!property) throw unavailableProperty();

  const start = appointmentInstant(date, "00:00");
  const end = appointmentInstant(date, "23:59");
  if (!start || !end) throw new AppError(422, "INVALID_APPOINTMENT_DATE", "La fecha no es válida");
  const confirmed = await prisma.appointment.findMany({
    where: confirmedInRange(property.agentId, start, end), select: { scheduledAt: true },
  });
  return appointmentAvailability(date, new Date(), confirmed.map(({ scheduledAt }) => scheduledAt));
}

export async function requestAppointment(propertyId: string, input: AppointmentRequest) {
  const scheduledAt = appointmentInstant(input.date, input.time);

  await prisma.$transaction(async (tx) => {
    const owner = await tx.property.findFirst({
      where: { id: propertyId, ...bookable }, select: { agentId: true },
    });
    if (!owner || !await lockAgent(tx, owner.agentId)) throw unavailableProperty();
    const property = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "properties"
      WHERE "id" = ${propertyId}::uuid AND "agentId" = ${owner.agentId}::uuid
        AND "status" = 'APPROVED' AND "deletedAt" IS NULL AND "publishedAt" IS NOT NULL
      FOR SHARE
    `;
    if (!property.length) throw unavailableProperty();
    const consentAt = new Date();
    const error = appointmentScheduleError(input.date, input.time, consentAt);
    if (!scheduledAt || error) {
      throw new AppError(422, "INVALID_APPOINTMENT_TIME", error ?? "El horario no es válido");
    }

    await assertSlotAvailable(tx, owner.agentId, scheduledAt);

    // Los índices parciales resuelven duplicados aun si dos solicitudes llegan simultáneamente.
    await tx.appointment.createMany({
      data: {
        propertyId,
        visitorName: input.visitorName,
        visitorPhone: input.visitorPhone,
        visitorEmail: input.visitorEmail,
        scheduledAt,
        modality: input.modality,
        message: input.message || null,
        consentAt,
      },
      skipDuplicates: true,
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

const appointmentSelect = {
  id: true,
  visitorName: true,
  visitorPhone: true,
  visitorEmail: true,
  status: true,
  scheduledAt: true,
  modality: true,
  message: true,
  property: { select: { id: true, title: true } },
} satisfies Prisma.AppointmentSelect;

export async function getAppointmentInbox(agentId: string, query: AppointmentQuery) {
  const scope = { property: { agentId } };
  const from = query.date ? appointmentInstant(query.date, "00:00") : null;
  const to = from ? new Date(from.getTime() + 86_400_000) : null;
  const where: Prisma.AppointmentWhereInput = {
    AND: [
      scope,
      {
        status: query.status,
        modality: query.modality,
        ...(from && to ? { scheduledAt: { gte: from, lt: to } } : {}),
        ...(query.search ? { property: { title: { contains: query.search, mode: "insensitive" } } } : {}),
      },
    ],
  };

  const totalsQuery = prisma.appointment.groupBy({ by: ["status"], where: scope, orderBy: { status: "asc" }, _count: { _all: true } });
  const [items, total, grouped] = await prisma.$transaction([
    prisma.appointment.findMany({
      where,
      select: appointmentSelect,
      orderBy: [{ scheduledAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * APPOINTMENTS_PER_PAGE,
      take: APPOINTMENTS_PER_PAGE,
    }),
    prisma.appointment.count({ where }),
    totalsQuery,
  ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  return { items, total, totals: new Map(grouped.map((row) => [row.status, row._count._all])) };
}

export async function transitionAppointment(agentId: string, id: string, action: AppointmentAction) {
  await prisma.$transaction(async (tx) => {
    // Todas las transiciones del agente comparten el mismo bloqueo de fila.
    if (!await lockAgent(tx, agentId)) throw new AppError(403, "FORBIDDEN", "No tienes acceso a las visitas");

    const appointment = await tx.appointment.findFirst({
      where: { id, property: { agentId } },
      select: { status: true, scheduledAt: true, property: { select: { status: true, deletedAt: true, publishedAt: true } } },
    });
    if (!appointment) throw new AppError(404, "APPOINTMENT_NOT_FOUND", "La visita no está disponible");

    const now = new Date();
    if (!canTransition(action, appointment.status, appointment.scheduledAt, now)) {
      throw new AppError(409, "INVALID_APPOINTMENT_TRANSITION", "El estado o la hora de la visita no permiten esta acción");
    }

    if (action === "confirm") {
      const { property, scheduledAt } = appointment;
      if (property.status !== "APPROVED" || property.deletedAt || !property.publishedAt) {
        throw new AppError(409, "PROPERTY_UNAVAILABLE", "La propiedad ya no está disponible para visitas");
      }
      await assertSlotAvailable(tx, agentId, scheduledAt);
    }

    const updated = await tx.appointment.updateMany({
      where: { id, status: appointmentTransitions[action].from, property: { agentId } },
      data: { status: appointmentTransitions[action].to },
    });
    if (updated.count !== 1) throw new AppError(409, "APPOINTMENT_CHANGED", "La visita ya cambió de estado. Actualiza el listado");
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}
