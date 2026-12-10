import { ArrowUpRight, LayoutDashboard, UserRound } from "lucide-react";
import { CurrencyPreference } from "@/features/properties/property-prices";
import { Brand } from "@/components/brand";
import { dashboardByRole, requireDashboardUser } from "@/features/auth/dashboard-session";
import { DashboardLink, UnsavedNavigation } from "@/features/auth/unsaved-navigation";
import { redirect } from "next/navigation";
import { getSession, sessionTiming } from "@/server/auth/session";
import { SessionMonitor } from "@/features/auth/session-monitor";
import { LogoutButton } from "@/features/auth/logout-button";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireDashboardUser();
  const dashboard = dashboardByRole[user.role];
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <UnsavedNavigation>
      <div className="dashboard-shell">
        <a className="skip-link" href="#panel-contenido">Ir al contenido</a>
        <header className="dashboard-header">
          <Brand guarded />
          <DashboardLink className="text-link" href="/">Portal público <ArrowUpRight size={15} aria-hidden="true" /></DashboardLink>
        </header>
        <aside className="dashboard-sidebar">
          <div className="dashboard-user">
            <span className="dashboard-role">{dashboard.label}</span>
            <strong>{user.name}</strong>
            <span className="dashboard-email">{user.email}</span>
          </div>
          <nav aria-label="Navegación privada">
            <DashboardLink className="dashboard-nav-link" href={dashboard.href}>
              <LayoutDashboard size={18} aria-hidden="true" /> {dashboard.title}
            </DashboardLink>
            {user.role === "AGENT" && (
              <DashboardLink documentNavigation className="dashboard-nav-link profile-nav-link" href="/dashboard/agente/perfil">
                <UserRound size={18} aria-hidden="true" /> Mi perfil
              </DashboardLink>
            )}
          </nav>
          <CurrencyPreference />
          <LogoutButton />
        </aside>
        <main className="dashboard-content" id="panel-contenido" tabIndex={-1}>
          <SessionMonitor initial={sessionTiming(session)} />
          {children}
        </main>
      </div>
    </UnsavedNavigation>
  );
}
