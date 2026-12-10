import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <section className="wrap route-message">
      <h1>Iniciar sesión</h1>
      <p>El acceso para agentes y supervisores estará disponible en una próxima etapa.</p>
      <Link className="button" href="/propiedades">Volver al catálogo</Link>
    </section>
  );
}
