import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { dashboardByRole, getDashboardUser } from "@/features/auth/dashboard-session";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage() {
  const user = await getDashboardUser();
  if (user) redirect(dashboardByRole[user.role].href);

  return (
    <section className="wrap login-page" aria-labelledby="login-title">
      <div className="login-aside">
        <Image src="/brand/habita.svg" width={72} height={72} alt="" />
        <p>Espacio de trabajo<br />HABITA</p>
      </div>
      <div className="login-panel">
        <h1 id="login-title">Iniciar sesión</h1>
        <p className="login-intro">Ingresa con tu cuenta de agente o supervisor.</p>
        <LoginForm />
      </div>
    </section>
  );
}
