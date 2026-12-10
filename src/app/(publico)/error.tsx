"use client";

import Link from "next/link";

export default function PublicError({ retry }: { retry: () => void }) {
  return (
    <section className="wrap route-message" role="alert">
      <h1>No pudimos cargar esta página</h1>
      <p>Intenta de nuevo en unos momentos.</p>
      <div className="actions">
        <button className="button" onClick={retry}>Volver a intentar</button>
        <Link className="text-link" href="/">Ir al inicio</Link>
      </div>
    </section>
  );
}
