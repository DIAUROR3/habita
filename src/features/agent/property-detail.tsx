"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Send, Trash2 } from "lucide-react";
import { PropertyPhoto } from "@/features/public-portal/property-photo";
import { RequestError, StatusBadge, useAgentNotice } from "./agent-feedback";
import { agentPath, editable, formatAmount, formatDate, requestData, statusLabels, type AgentProperty } from "./property-api";
import { usePropertyResource } from "./use-property-resource";

type Action = "submit" | "delete";

export function AgentPropertyDetail({ id }: { id: string }) {
  const path = `/api/properties/${id}`;
  const load = useCallback((signal: AbortSignal) => requestData<AgentProperty>(path, { signal }), [path]);
  const { data, pending, error, retry } = usePropertyResource(load);

  return (
    <section className="dashboard-home agent-page">
      <Link className="text-link agent-back" href={agentPath}><ArrowLeft size={17} aria-hidden="true" /> Mis propiedades</Link>
      {pending ? <p role="status">Cargando propiedad…</p> :
        data ? <PropertyDetails property={data} /> : (
          <>
            <h1>Detalle de propiedad</h1>
            <RequestError error={error} retry={retry} />
          </>
        )}
    </section>
  );
}

function PropertyDetails({ property }: { property: AgentProperty }) {
  const [current, setCurrent] = useState(property);
  const [action, setAction] = useState<Action>("submit");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<unknown>();
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const notify = useAgentNotice();
  const lastReturn = current.reviews.find((review) => review.newStatus === "RETURNED" && review.observations);
  const base = `/api/properties/${current.id}`;
  const deleteAction = action === "delete";
  const submitLabel = current.status === "RETURNED" ? "Reenviar a revisión" : "Enviar a revisión";

  function open(nextAction: Action) {
    setAction(nextAction);
    setFailure(undefined);
    dialog.current?.showModal();
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailure(undefined);

    try {
      if (deleteAction) {
        await requestData(base, { method: "DELETE" });
        dialog.current?.close();
        notify("Borrador eliminado.");
        router.replace(agentPath);
      } else {
        const updated = await requestData<AgentProperty>(`${base}/submit`, { method: "POST" });
        setCurrent(updated);
        dialog.current?.close();
        notify("Propiedad enviada a revisión.");
      }
    } catch (error) {
      setFailure(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="agent-heading">
        <div>
          <StatusBadge status={current.status} />
          <h1>{current.title}</h1>
          <p>{current.category.name} · {current.zone}, {current.city}</p>
        </div>
      </header>
      {editable(current.status) && (
        <div className="agent-actions">
          <Link className="button outline" href={`${agentPath}/${current.id}/editar`}>
            <Pencil size={16} aria-hidden="true" /> {current.status === "RETURNED" ? "Corregir propiedad" : "Editar propiedad"}
          </Link>
          <button className="button" type="button" onClick={() => open("submit")}><Send size={16} aria-hidden="true" /> {submitLabel}</button>
          {current.status === "DRAFT" && (
            <button className="button danger-outline" type="button" onClick={() => open("delete")}><Trash2 size={16} aria-hidden="true" /> Eliminar borrador</button>
          )}
        </div>
      )}
      {current.status === "RETURNED" && lastReturn && (
        <section className="agent-observations">
          <h2>Observaciones del supervisor</h2>
          <p>{lastReturn.observations}</p>
        </section>
      )}
      <div className="agent-detail-grid">
        <section className="agent-panel">
          <PropertyPhoto source={current.imageUrl} title={current.title} />
          <h2>Descripción</h2>
          <p className="agent-description">{current.description}</p>
        </section>
        <section className="agent-panel">
          <h2>Precios guardados</h2>
          <dl className="agent-facts">
            <div><dt>Precio en USD</dt><dd>USD {formatAmount.format(Number(current.priceUsd))}</dd></div>
            <div><dt>Precio en BOB</dt><dd>BOB {formatAmount.format(Number(current.priceBob))}</dd></div>
            <div><dt>Última actualización</dt><dd>{formatDate.format(new Date(current.updatedAt))}</dd></div>
            {current.publishedAt && <div><dt>Publicación</dt><dd>{formatDate.format(new Date(current.publishedAt))}</dd></div>}
          </dl>
        </section>
      </div>
      <section className="agent-panel agent-history">
        <h2>Historial de estados</h2>
        {current.reviews.length ? (
          <ol className="agent-timeline">
            {current.reviews.map((review) => (
              <li key={review.id}>
                <p>{review.previousStatus ? `${statusLabels[review.previousStatus]} → ` : ""}<strong>{statusLabels[review.newStatus]}</strong></p>
                <p className="agent-event-meta">
                  <time dateTime={review.createdAt}>{formatDate.format(new Date(review.createdAt))}</time> · {review.actor.name} ({review.actor.role === "SUPERVISOR" ? "Supervisor" : "Agente"})
                </p>
                {review.observations && <p className="agent-description">{review.observations}</p>}
              </li>
            ))}
          </ol>
        ) : <p>Aún no hay cambios registrados.</p>}
      </section>
      <dialog ref={dialog} className="agent-dialog" aria-labelledby="confirmation-title" onCancel={(event) => { if (busy) event.preventDefault(); }}>
        <form onSubmit={confirm}>
          <h2 id="confirmation-title">{deleteAction ? "¿Eliminar este borrador?" : current.status === "RETURNED" ? "¿Reenviar a revisión?" : "¿Enviar a revisión?"}</h2>
          <p>{deleteAction ? "El borrador se quitará de tu listado." : "Mientras la propiedad esté en revisión, solo podrás consultarla."}</p>
          {failure !== undefined && <RequestError error={failure} />}
          <div className="agent-actions">
            <button className="button outline" type="button" autoFocus disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button>
            <button className={deleteAction ? "button danger-button" : "button"} type="submit" disabled={busy}>
              {busy ? "Procesando…" : deleteAction ? "Confirmar eliminación" : "Confirmar envío"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
