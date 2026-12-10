"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, X } from "lucide-react";
import { errorMessage, PropertyApiError, statusLabels } from "./property-api";
import type { PropertyStatus } from "@/generated/prisma/enums";

const NoticeContext = createContext<(message: string) => void>(() => {});
const RevisionContext = createContext(0);

export function PropertyFeedback({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);

  function notify(message: string) {
    setMessage(message);
    setRevision((value) => value + 1);
  }

  return (
    <NoticeContext.Provider value={notify}>
      {message && (
        <div className="agent-notice">
          <p role="status"><CheckCircle2 size={18} aria-hidden="true" /> {message}</p>
          <button type="button" onClick={() => setMessage("")} aria-label="Cerrar aviso"><X size={17} aria-hidden="true" /></button>
        </div>
      )}
      <RevisionContext.Provider value={revision}>{children}</RevisionContext.Provider>
    </NoticeContext.Provider>
  );
}

export function usePropertyNotice() {
  return useContext(NoticeContext);
}

export function usePropertyRevision() {
  return useContext(RevisionContext);
}

export function RequestError({ error, retry }: { error: unknown; retry?: () => void }) {
  const status = error instanceof PropertyApiError ? error.status : undefined;
  return (
    <div className="agent-error">
      <p role="alert">{errorMessage(error)}</p>
      {status === 401 ? <Link className="text-link" href="/login">Iniciar sesión</Link> :
        retry && status !== 404 && <button className="button outline" type="button" onClick={retry}>Reintentar</button>}
    </div>
  );
}

export function StatusBadge({ status }: { status: PropertyStatus }) {
  return <span className="property-status" data-status={status}>{statusLabels[status]}</span>;
}
