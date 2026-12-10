import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap route-message">
      <h1>Página no disponible</h1>
      <p>La página solicitada no está disponible en el portal público.</p>
      <Link className="button" href="/propiedades">Volver al catálogo</Link>
    </section>
  );
}
