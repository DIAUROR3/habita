import Link from "next/link";
import { Brand } from "@/components/brand";
import { PublicNavigation } from "@/features/public-portal/public-navigation";

const photoCredits = [
  { category: "Portada", author: "vcmxnajg1", file: "Modern-home-dusk_(Creative_Commons).jpg", license: "CC BY 2.0" },
  { category: "Casa", author: "Jarosław Ceborski", file: "Living_room_(Unsplash).jpg", license: "CC0 1.0" },
  { category: "Departamento", author: "Scott Webb", file: "Apartment-1851201_960_720.jpg", license: "CC0 1.0" },
  { category: "Terreno", author: "Eric Fischer", file: "Vacant_lot_(18609809275).jpg", license: "CC BY 2.0" },
  { category: "Oficina", author: "Echo Grid", file: "Gray_office_building_facade_(Unsplash).jpg", license: "CC0 1.0" },
  { category: "Local comercial", author: "Hjamesberglen", file: "Aetherius_House,_shopfront.jpg", license: "CC0 1.0" },
] as const;

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a className="skip-link" href="#contenido">Ir al contenido</a>
      <header className="site-header">
        <div className="wrap header-inner">
          <Brand />
          <PublicNavigation />
        </div>
      </header>
      <main id="contenido" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <div className="wrap footer-inner">
          <Link className="brand" href="/">HABITA</Link>
          <span>Portal inmobiliario en Bolivia</span>
          <Link href="/propiedades">Explorar propiedades</Link>
        </div>
        <details className="wrap photo-credits">
          <summary>Créditos de fotografías</summary>
          <ul>
            {photoCredits.map(({ category, author, file, license }) => (
              <li key={file}>
                {category} · <a href={`https://commons.wikimedia.org/wiki/File:${file}`}>{author}</a> ·{" "}
                <a href={license === "CC BY 2.0" ? "https://creativecommons.org/licenses/by/2.0/" : "https://creativecommons.org/publicdomain/zero/1.0/"}>{license}</a>
              </li>
            ))}
          </ul>
          <p>Las imágenes ilustrativas se muestran recortadas y optimizadas para la web.</p>
        </details>
      </footer>
    </>
  );
}
