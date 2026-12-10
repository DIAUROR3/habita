"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { PropertyApiError, requestData } from "@/features/properties/property-api";
import { RequestError } from "@/features/properties/property-feedback";
import { appointmentDateTime, appointmentModalityLabels } from "./appointment-display";
import { appointmentHours, appointmentHoursText, appointmentInstant } from "./appointment-policy";
import { appointmentRequestSchema, appointmentScheduleError } from "./appointment.schema";

import { AppointmentSlotPicker } from "./appointment-slot-picker";
import type { AppointmentRequest } from "./appointment.schema";

type Field = "visitorName" | "visitorPhone" | "visitorEmail" | "date" | "time" | "modality" | "message" | "consent";

export function AppointmentRequestForm({ propertyId, firstDate, lastDate }: {
  propertyId: string; firstDate: string; lastDate: string;
}) {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<unknown>();
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState<{ instant: Date; modality: AppointmentRequest["modality"] }>();
  const [date, setDate] = useState(firstDate);
  const [slotRevision, setSlotRevision] = useState(0);
  const url = `/api/public/properties/${propertyId}/appointments`;

  function field(name: Field) {
    return { id: `appointment-${name}`, name, "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `appointment-${name}-error` : undefined };
  }

  function feedback(name: Field) {
    return errors[name] && <p id={`appointment-${name}-error`} className="form-error">{errors[name]}</p>;
  }

  function showErrors(form: HTMLFormElement, messages: typeof errors) {
    setErrors(messages);
    const first = Object.keys(messages)[0];
    if (first) form.querySelector<HTMLElement>(`#appointment-${first}`)?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = { ...Object.fromEntries(data), consent: data.has("consent") };
    const parsed = appointmentRequestSchema.safeParse(values);
    setFailure(undefined);
    if (!parsed.success) {
      const { fieldErrors } = parsed.error.flatten();
      showErrors(form, Object.fromEntries(Object.entries(fieldErrors).map(([name, messages]) => [name, messages[0]])));
      return;
    }
    const scheduleError = appointmentScheduleError(parsed.data.date, parsed.data.time, new Date());
    if (scheduleError) {
      showErrors(form, { time: scheduleError });
      return;
    }

    setErrors({});
    setPending(true);
    try {
      await requestData(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const { date, time, modality } = parsed.data;
      const instant = appointmentInstant(date, time);
      if (instant) setReceipt({ instant, modality });
    } catch (error) {
      setFailure(error);
      if (error instanceof PropertyApiError && (error.status === 409 || error.code === "INVALID_APPOINTMENT_TIME")) {
        setSlotRevision((previous) => previous + 1);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section id="solicitar-visita" className="appointment-request" aria-labelledby="appointment-title" tabIndex={-1}>
      <h2 id="appointment-title">Solicitar visita</h2>
      {receipt ? (
        <div className="appointment-receipt">
          <p role="status"><CheckCircle2 size={19} aria-hidden="true" /> Solicitud recibida. El agente debe confirmar la disponibilidad.</p>
          <dl>
            <div><dt>Fecha y hora en La Paz</dt><dd>{appointmentDateTime.format(receipt.instant)}</dd></div>
            <div><dt>Modalidad</dt><dd>{appointmentModalityLabels[receipt.modality]}</dd></div>
            <div><dt>Estado</dt><dd>Pendiente de confirmación</dd></div>
          </dl>
          <p className="agent-note">Si ya solicitaste este turno, tu solicitud anterior sigue en la bandeja del agente.</p>
        </div>
      ) : (
        <>
          <p className="agent-note">Hora de La Paz · Turnos de {appointmentHours.intervalMinutes} minutos de {appointmentHoursText} · Hasta {appointmentHours.daysAhead} días de anticipación.</p>
          <form method="post" className="appointment-form" noValidate onSubmit={submit} aria-busy={pending}>
            <fieldset className="appointment-fields" aria-labelledby="appointment-title" disabled={pending}>
              <div className="field">
                <label htmlFor="appointment-visitorName">Nombre</label>
                <input {...field("visitorName")} autoComplete="name" maxLength={120} required />
                {feedback("visitorName")}
              </div>
              <div className="field">
                <label htmlFor="appointment-visitorPhone">Teléfono</label>
                <input {...field("visitorPhone")} type="tel" autoComplete="tel" maxLength={40} required />
                {feedback("visitorPhone")}
              </div>
              <div className="field">
                <label htmlFor="appointment-visitorEmail">Correo electrónico</label>
                <input {...field("visitorEmail")} type="email" autoComplete="email" spellCheck={false} maxLength={254} required />
                {feedback("visitorEmail")}
              </div>
              <div className="field">
                <label htmlFor="appointment-modality">Modalidad</label>
                <select {...field("modality")} required defaultValue="">
                  <option value="">Selecciona una modalidad</option>
                  {Object.entries(appointmentModalityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                {feedback("modality")}
              </div>
              <div className="field">
                <label htmlFor="appointment-date">Fecha</label>
                <input {...field("date")} type="date" min={firstDate} max={lastDate} required value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    setFailure(undefined);
                    setErrors((previous) => ({ ...previous, time: undefined, date: undefined }));
                  }} />
                {feedback("date")}
              </div>
              <div className="appointment-full">
                {date ? <AppointmentSlotPicker key={`${date}-${slotRevision}`} url={url} date={date} error={errors.time} />
                  : <p className="agent-note">Selecciona una fecha para consultar los horarios.</p>}
              </div>
              <div className="field appointment-full">
                <label htmlFor="appointment-message">Mensaje (opcional)</label>
                <textarea {...field("message")} maxLength={500} rows={3} />
                {feedback("message")}
              </div>
              <div className="appointment-full">
                <label className="appointment-consent" htmlFor="appointment-consent">
                  <input {...field("consent")} type="checkbox" required />
                  <span>Autorizo que el agente de esta propiedad use mis datos de contacto para coordinar la visita.</span>
                </label>
                {feedback("consent")}
              </div>
              <div className="appointment-trap" aria-hidden="true">
                <label htmlFor="appointment-website">Deja este campo vacío</label>
                <input id="appointment-website" name="website" tabIndex={-1} autoComplete="off" maxLength={200} />
              </div>
            </fieldset>
            {failure !== undefined && <RequestError error={failure} />}
            <button type="submit" className="button" disabled={pending}>{pending ? "Enviando solicitud…" : "Enviar solicitud"}</button>
          </form>
        </>
      )}
    </section>
  );
}
