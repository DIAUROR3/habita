"use client";

export default function VisitsError({ retry }: { retry: () => void }) {
  return (
    <section className="dashboard-home agent-page">
      <h1>Mis visitas</h1>
      <div className="agent-error">
        <p role="alert">No pudimos cargar las visitas.</p>
        <button className="button outline" type="button" onClick={retry}>Reintentar</button>
      </div>
    </section>
  );
}
