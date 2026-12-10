"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { AppointmentStatus } from "@/generated/prisma/enums";
import { RequestError, usePropertyNotice } from "@/features/properties/property-feedback";
import { requestData } from "@/features/properties/property-api";
import { appointmentActions, type AppointmentAction } from "./appointment.schema";
import { appointmentTransitions, canTransition } from "./appointment-transitions";

export function AppointmentActions({ id, status, scheduledAt, referenceTime }: {
  id: string; status: AppointmentStatus; scheduledAt: string; referenceTime: string;
}) {
  const router = useRouter();
  const notify = usePropertyNotice();
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<AppointmentAction>("confirm");
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const actions = appointmentActions.filter((action) => canTransition(action, status, new Date(scheduledAt), new Date(referenceTime)));
  if (!actions.length) return null;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await requestData(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: selected }),
      });
      dialog.current?.close();
      notify(appointmentTransitions[selected].success);
      router.refresh();
    } catch (error) {
      setError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="contact-actions">
        {actions.map((action) => (
          <button key={action} className={action === "confirm" ? "button" : "button outline"} type="button" onClick={() => {
            setSelected(action);
            setError(undefined);
            dialog.current?.showModal();
          }}>{appointmentTransitions[action].label}</button>
        ))}
      </div>
      <dialog ref={dialog} className="agent-dialog" aria-labelledby={`visit-dialog-${id}`}
        onCancel={(event) => { if (busy) event.preventDefault(); }}>
        <form method="dialog" className="review-form" onSubmit={save} aria-busy={busy}>
          <h2 id={`visit-dialog-${id}`}>{appointmentTransitions[selected].label} visita</h2>
          <p>El cambio se registrará en la bandeja. Puedes contactar al visitante manualmente.</p>
          {error !== undefined && <RequestError error={error} />}
          <div className="agent-actions">
            <button type="button" className="button outline" autoFocus disabled={busy} onClick={() => dialog.current?.close()}>Volver</button>
            <button type="submit" className="button" disabled={busy}>{busy ? "Guardando…" : "Confirmar cambio"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
