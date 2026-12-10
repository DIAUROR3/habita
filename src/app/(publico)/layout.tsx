import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "@/components/brand";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a className="skip-link" href="#contenido">Ir al contenido</a>
      <header className="site-header">
        <div className="wrap header-inner">
          <Brand />
          <nav aria-label="Navegación principal">
            <Link href="/propiedades">Propiedades</Link>
            <Link className="login-link" href="/login">
              Iniciar sesión <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>
      <main id="contenido" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <div className="wrap footer-inner">
          <Link className="brand" href="/">HABITA</Link>
          <span>Portal inmobiliario en Bolivia</span>
          <Link href="/propiedades">Explorar propiedades</Link>
        </div>
      </footer>
    </>
  );
}
