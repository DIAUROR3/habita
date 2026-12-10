export const APPOINTMENT_TIME_ZONE = "America/La_Paz";

export const appointmentHours = {
  opensAtHour: 9,
  closesAtHour: 18,
  intervalMinutes: 30,
  daysAhead: 30,
} as const;

const dayMs = 86_400_000;
const openMinutes = appointmentHours.opensAtHour * 60;
const closeMinutes = appointmentHours.closesAtHour * 60;
export const appointmentIntervalMs = appointmentHours.intervalMinutes * 60_000;
const formattedHour = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
export const appointmentHoursText = `${formattedHour(appointmentHours.opensAtHour)} a ${formattedHour(appointmentHours.closesAtHour)}`;

export const appointmentSlots = Array.from(
  { length: (closeMinutes - openMinutes) / appointmentHours.intervalMinutes },
  (_, index) => {
    const minutes = openMinutes + index * appointmentHours.intervalMinutes;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  },
);

const dateFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: APPOINTMENT_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
});
const clockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: APPOINTMENT_TIME_ZONE, hourCycle: "h23", hour: "2-digit", minute: "2-digit",
});
const offsetFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: APPOINTMENT_TIME_ZONE, timeZoneName: "longOffset",
});

export function appointmentLocalDate(date: Date) {
  return dateFormat.format(date);
}

export function appointmentDeadline(now: Date) {
  return new Date(now.getTime() + appointmentHours.daysAhead * dayMs);
}

/** Convierte el reloj civil de La Paz a un instante y comprueba que la zona lo reproduzca. */
export function appointmentInstant(date: string, time: string): Date | null {
  const reference = new Date(`${date}T${time}:00Z`);
  if (!Number.isFinite(reference.getTime())) return null;
  const offset = offsetFormat.formatToParts(reference).find((part) => part.type === "timeZoneName")?.value;
  if (!offset) return null;
  const instant = new Date(`${date}T${time}:00${offset === "GMT" ? "Z" : offset.slice(3)}`);
  if (!Number.isFinite(instant.getTime())) return null;
  return appointmentLocalDate(instant) === date && clockFormat.format(instant) === time ? instant : null;
}

export type AppointmentSlotState = "available" | "occupied" | "past" | "outside";
export type AppointmentSlot = { time: string; state: AppointmentSlotState };

export function appointmentOverlap(first: Date, second: Date) {
  return Math.abs(first.getTime() - second.getTime()) < appointmentIntervalMs;
}

export function appointmentAvailability(date: string, now: Date, confirmed: Date[]): AppointmentSlot[] {
  return appointmentSlots.map((time) => {
    const instant = appointmentInstant(date, time);
    const state = !instant || instant > appointmentDeadline(now) ? "outside"
      : instant <= now ? "past"
        : confirmed.some((visit) => appointmentOverlap(instant, visit)) ? "occupied" : "available";
    return { time, state };
  });
}
