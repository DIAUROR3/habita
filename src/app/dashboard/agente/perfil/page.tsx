import type { Metadata } from "next";
import { requireDashboardUser } from "@/features/auth/dashboard-session";
import { CommercialProfileForm } from "@/features/agent/commercial-profile-form";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function AgentProfilePage() {
  const user = await requireDashboardUser("AGENT");
  const profile = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { commercialPhone: true },
  });
  return (
    <section className="dashboard-home agent-page">
      <header className="agent-heading"><h1>Mi perfil</h1></header>
      <CommercialProfileForm initialPhone={profile.commercialPhone ?? ""} />
    </section>
  );
}
