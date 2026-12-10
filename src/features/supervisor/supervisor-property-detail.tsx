"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Check, RotateCcw } from "lucide-react";
import { PropertyApiError, requestData, supervisorPath, type PrivateProperty } from "@/features/properties/property-api";
import { RequestError, usePropertyNotice } from "@/features/properties/property-feedback";
import { PropertyRecord, PropertyRecordHeading } from "@/features/properties/property-record";
import { reviewPropertySchema, type ReviewPropertyInput } from "@/features/properties/review.schema";
import { usePropertyResource } from "@/features/properties/use-property-resource";

export function SupervisorPropertyDetail({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => requestData<PrivateProperty>(`/api/properties/${id}`, { signal }), [id]);
  const { data, pending, error, retry } = usePropertyResource(load);

  return (
    <section className="dashboard-home agent-page">
      <Link className="text-link agent-back" href={supervisorPath}><ArrowLeft size={17} aria-hidden="true" /> Volver al listado</Link>
      {pending ? <p role="status">Cargando propiedad…</p> : data ? (
        <ReviewDetails property={data} reload={retry} />
      ) : (
        <>
          <h1>Detalle de revisión</h1>
          <RequestError error={error} retry={retry} />
        </>
      )}
    </section>
  );
}

function ReviewDetails({ property, reload }: { property: PrivateProperty; reload: () => void }) {
  const [current, setCurrent] = useState(property);
  const [action, setAction] = useState<ReviewPropertyInput["action"]>("APPROVE");
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState("");
  const [error, setError] = useState<unknown>();
  const dialog = useRef<HTMLDialogElement>(null);
  const notify = usePropertyNotice();
  const returning = action === "RETURN";
  const stale = error instanceof PropertyApiError && error.status === 409;

  function open(next: ReviewPropertyInput["action"]) {
    setAction(next);
    setInvalid("");
    setError(undefined);
    dialog.current?.querySelector("form")?.reset();
    dialog.current?.showModal();
  }

  async function complete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || stale || current.status !== "IN_REVIEW") return;
    const form = event.currentTarget;
    const observations = new FormData(form).get("observations");
    const parsed = reviewPropertySchema.safeParse(returning ? { action, observations } : { action });
    if (!parsed.success) {
      setInvalid(parsed.error.issues[0]?.message ?? "Revisa las observaciones.");
      form.querySelector("textarea")?.focus();
      return;
    }

    setBusy(true);
    setInvalid("");
    setError(undefined);

    try {
      const updated = await requestData<PrivateProperty>(`/api/properties/${current.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      dialog.current?.close();
      setCurrent(updated);
      notify(returning ? "Propiedad devuelta al agente." : "Propiedad aprobada y publicada.");
    } catch (error) {
      setError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PropertyRecordHeading property={current} />
      {current.status === "IN_REVIEW" && (
        <div className="agent-actions review-actions">
          <button type="button" className="button" onClick={() => open("APPROVE")}><Check size={17} aria-hidden="true" /> Aprobar propiedad</button>
          <button type="button" className="button outline" onClick={() => open("RETURN")}><RotateCcw size={17} aria-hidden="true" /> Devolver propiedad</button>
        </div>
      )}
      <PropertyRecord property={current} />
      <dialog ref={dialog} className="agent-dialog" aria-labelledby="review-dialog-title" onCancel={(event) => { if (busy) event.preventDefault(); }}>
        <form method="dialog" className="review-form" onSubmit={complete} noValidate aria-busy={busy}>
          <h2 id="review-dialog-title">{returning ? "Devolver propiedad" : "Aprobar propiedad"}</h2>
          <p>{returning ? "Indica los cambios que el agente debe realizar antes de reenviar la propiedad." : "La propiedad se publicará en el catálogo público al confirmar la aprobación."}</p>
          {returning && (
            <div className="field">
              <label htmlFor="review-observations">Observaciones obligatorias</label>
              <textarea id="review-observations" name="observations" required maxLength={2000} rows={5} readOnly={busy} onChange={() => { if (invalid) setInvalid(""); }}
                aria-invalid={Boolean(invalid)} aria-describedby={invalid ? "review-error" : "review-observations-help"} />
              {invalid ? <p className="form-error" id="review-error" role="alert">{invalid}</p> :
                <p className="agent-note" id="review-observations-help">Entre 5 y 2000 caracteres.</p>}
            </div>
          )}
          {error !== undefined && <RequestError error={error} retry={stale ? reload : undefined} />}
          <div className="agent-actions">
            <button type="button" className="button outline" autoFocus disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button>
            <button type="submit" className="button" disabled={busy || stale}>
              {busy ? "Guardando…" : returning ? "Confirmar devolución" : "Confirmar aprobación"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
