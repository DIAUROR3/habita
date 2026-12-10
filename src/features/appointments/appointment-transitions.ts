import type { AppointmentStatus } from "@/generated/prisma/enums";
import { appointmentIntervalMs } from "./appointment-policy";
import type { AppointmentAction } from "./appointment.schema";

export const appointmentTransitions = {
  confirm: { from: "PENDING", to: "CONFIRMED", label: "Confirmar", success: "Visita confirmada." },
  reject: { from: "PENDING", to: "REJECTED", label: "Rechazar", success: "Solicitud rechazada." },
  cancel: { from: "CONFIRMED", to: "CANCELLED", label: "Cancelar", success: "Visita cancelada." },
  complete: { from: "CONFIRMED", to: "COMPLETED", label: "Marcar como realizada", success: "Visita marcada como realizada." },
} as const;

export function canTransition(action: AppointmentAction, status: AppointmentStatus, scheduledAt: Date, now: Date) {
  if (appointmentTransitions[action].from !== status) return false;
  if (action === "confirm") return scheduledAt > now;
  if (action === "complete") return scheduledAt.getTime() + appointmentIntervalMs <= now.getTime();
  return true;
}
