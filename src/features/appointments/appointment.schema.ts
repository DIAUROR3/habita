import { z } from "zod";
import { AppointmentModality, AppointmentStatus } from "@/generated/prisma/enums";
import { validatedTextSchema } from "@/features/properties/property-text";
import { normalizePhone } from "@/features/auth/commercial-profile";
import { appointmentDeadline, appointmentHours, appointmentHoursText, appointmentInstant, appointmentSlots } from "./appointment-policy";

export const appointmentRequestSchema = z.strictObject({
  visitorName: validatedTextSchema({ min: 2, max: 120, letters: 2, label: "El nombre" })
    .refine((name) => /^\p{L}[\p{L}\p{M}]*(?:[ '’-]\p{L}[\p{L}\p{M}]*)*$/u.test(name),
      "Ingresa un nombre con letras, espacios, apóstrofes o guiones."),
  visitorPhone: z.string().trim().max(40).transform((input, context) => {
    const phone = normalizePhone(input);
    if (phone) return phone;
    context.addIssue({ code: "custom", message: "Ingresa 8 dígitos de Bolivia o un teléfono con código internacional." });
    return z.NEVER;
  }),
  visitorEmail: z.string().trim().toLowerCase().max(254).email("Ingresa un correo electrónico válido."),
  date: z.iso.date("Selecciona una fecha válida."),
  time: z.string({ error: "Selecciona un horario disponible." }).refine((value) => appointmentSlots.includes(value), `Selecciona un turno de ${appointmentHours.intervalMinutes} minutos de ${appointmentHoursText}.`),
  modality: z.enum(AppointmentModality, { error: "Selecciona una modalidad de visita." }),
  message: z.string().trim().max(500, "El mensaje admite hasta 500 caracteres.").optional(),
  consent: z.literal(true, { error: "Autoriza el uso de tus datos para coordinar la visita." }),
  website: z.string().max(200).optional(),
});

export type AppointmentRequest = z.infer<typeof appointmentRequestSchema>;

export function appointmentScheduleError(date: string, time: string, now: Date) {
  if (!appointmentSlots.includes(time)) return "El horario está fuera de los turnos disponibles.";
  const instant = appointmentInstant(date, time);
  if (!instant || instant <= now) return "Elige una fecha y hora futuras.";
  if (instant > appointmentDeadline(now)) return `Puedes solicitar una visita con hasta ${appointmentHours.daysAhead} días de anticipación.`;
  return null;
}

export const appointmentActions = ["confirm", "reject", "cancel", "complete"] as const;
export const appointmentActionSchema = z.strictObject({ action: z.enum(appointmentActions) });
export type AppointmentAction = typeof appointmentActions[number];

export const appointmentQuerySchema = z.object({
  status: z.enum(AppointmentStatus).optional(),
  modality: z.enum(AppointmentModality).optional(),
  date: z.iso.date().optional(),
  search: z.string().trim().max(160).default(""),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export type AppointmentQuery = z.infer<typeof appointmentQuerySchema>;
