import Link from "next/link";
import { ArrowUpRight, LayoutDashboard } from "lucide-react";
import { Brand } from "@/components/brand";
import { dashboardByRole, requireDashboardUser } from "@/features/auth/dashboard-session";
import { LogoutButton } from "@/features/auth/logout-button";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireDashboardUser();
  const dashboard = dashboardByRole[user.role];

  return (
    <div className="dashboard-shell">
      <a className="skip-link" href="#panel-contenido">Ir al contenido</a>
      <header className="dashboard-header">
        <Brand />
        <Link className="text-link" href="/">Portal público <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </header>
      <aside className="dashboard-sidebar">
        <div className="dashboard-user">
          <span className="dashboard-role">{dashboard.label}</span>
          <strong>{user.name}</strong>
          <span className="dashboard-email">{user.email}</span>
        </div>
        <nav aria-label="Navegación privada">
          <Link className="dashboard-nav-link" href={dashboard.href}>
            <LayoutDashboard size={18} aria-hidden="true" /> {dashboard.title}
          </Link>
        </nav>
        <LogoutButton />
      </aside>
      <main className="dashboard-content" id="panel-contenido" tabIndex={-1}>{children}</main>
    </div>
  );
}
