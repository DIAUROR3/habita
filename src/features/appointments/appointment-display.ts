import { AppointmentModality, AppointmentStatus } from "@/generated/prisma/enums";
import { APPOINTMENT_TIME_ZONE } from "./appointment-policy";

export const appointmentStatusLabels = {
  PENDING: "Pendientes",
  CONFIRMED: "Confirmadas",
  REJECTED: "Rechazadas",
  COMPLETED: "Realizadas",
  CANCELLED: "Canceladas",
} satisfies Record<AppointmentStatus, string>;

export const appointmentModalityLabels = {
  IN_PERSON: "Presencial",
  VIRTUAL: "Virtual",
} satisfies Record<AppointmentModality, string>;

export const appointmentDateTime = new Intl.DateTimeFormat("es-BO", {
  dateStyle: "medium", timeStyle: "short", timeZone: APPOINTMENT_TIME_ZONE,
});
