"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

export function PublicNavigation() {
  const segment = useSelectedLayoutSegment();

  return (
    <nav aria-label="Navegación principal">
      <Link href="/propiedades" aria-current={segment === "propiedades" ? "true" : undefined}>Propiedades</Link>
      <Link className="login-link" href="/login" aria-current={segment === "login" ? "page" : undefined}>
        Iniciar sesión <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </nav>
  );
}
