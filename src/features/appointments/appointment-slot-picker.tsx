"use client";

import { useCallback } from "react";
import { RequestError } from "@/features/properties/property-feedback";
import { requestData } from "@/features/properties/property-api";
import { usePropertyResource } from "@/features/properties/use-property-resource";
import { type AppointmentSlot } from "./appointment-policy";

const labels = { available: "Disponible", occupied: "Ocupado", past: "Pasado", outside: "Fuera de plazo" };

export function AppointmentSlotPicker({ url, date, error }: { url: string; date: string; error?: string }) {
  const load = useCallback((signal: AbortSignal) =>
    requestData<AppointmentSlot[]>(`${url}/availability?${new URLSearchParams({ date })}`, { signal }), [url, date]);
  const { data, pending, error: failure, retry } = usePropertyResource(load);

  return (
    <fieldset className="appointment-slots" id="appointment-time" tabIndex={-1}
      aria-describedby={error ? "appointment-time-error" : undefined}>
      <legend>Hora en La Paz</legend>
      {pending && <p role="status">Consultando horarios…</p>}
      {failure !== undefined && <RequestError error={failure} retry={retry} />}
      {data && (
        <>
          {!data.some(({ state }) => state === "available") && <p role="status">No quedan turnos disponibles para esta fecha.</p>}
          <div className="appointment-slot-grid">
            {data.map(({ time, state }) => (
              <label key={time} className="appointment-slot" data-slot-state={state}>
                <input type="radio" name="time" value={time} disabled={state !== "available"} required />
                <span><strong>{time}</strong><small>{labels[state]}</small></span>
              </label>
            ))}
          </div>
        </>
      )}
      {error && <p className="form-error" id="appointment-time-error">{error}</p>}
    </fieldset>
  );
}
