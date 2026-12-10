"use client";

import { usePathname } from "next/navigation";
import { CalendarDays, LayoutDashboard, UserRound } from "lucide-react";
import { DashboardLink } from "./unsaved-navigation";

export function DashboardNavigation({ href, title, agent }: { href: string; title: string; agent: boolean }) {
  const pathname = usePathname();
  const visits = `${href}/visitas`;
  const profile = `${href}/perfil`;
  const current = agent && (pathname === visits || pathname === profile) ? pathname : href;

  return (
    <nav aria-label="Navegación privada" className="dashboard-nav">
      <DashboardLink className="dashboard-nav-link" href={href} aria-current={current === href ? "page" : undefined}>
        <LayoutDashboard size={18} aria-hidden="true" /> {title}
      </DashboardLink>
      {agent && (
        <>
          <DashboardLink className="dashboard-nav-link" href={visits} aria-current={current === visits ? "page" : undefined}>
            <CalendarDays size={18} aria-hidden="true" /> Mis visitas
          </DashboardLink>
          <DashboardLink documentNavigation className="dashboard-nav-link" href={profile} aria-current={current === profile ? "page" : undefined}>
            <UserRound size={18} aria-hidden="true" /> Mi perfil
          </DashboardLink>
        </>
      )}
    </nav>
  );
}
