export default function LoadingProperties() {
  return (
    <section className="wrap catalog-loading" role="status">
      <p className="eyebrow">Cargando propiedades…</p>
      <div className="property-grid" aria-hidden="true">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    </section>
  );
}
