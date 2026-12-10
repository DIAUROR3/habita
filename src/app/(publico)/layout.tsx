import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a className="skip-link" href="#contenido">Ir al contenido</a>
      <header className="site-header">
        <div className="wrap header-inner">
          <Link className="brand" href="/">
            <Image src="/brand/habita.svg" alt="" width={38} height={38} />
            HABITA
          </Link>
          <nav aria-label="Navegación principal">
            <Link href="/propiedades">Propiedades</Link>
            <Link className="login-link" href="/iniciar-sesion">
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
