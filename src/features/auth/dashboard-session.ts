import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import type { Role } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/server/auth/authorization";

export const dashboardByRole = {
  AGENT: { href: "/dashboard/agente", label: "Agente", title: "Panel de agente" },
  SUPERVISOR: { href: "/dashboard/supervisor", label: "Supervisor", title: "Panel de supervisor" },
} as const satisfies Record<Role, { href: string; label: string; title: string }>;

export const getDashboardUser = cache(getCurrentUser);

export async function requireDashboardUser(role?: Role) {
  const user = await getDashboardUser();

  if (!user) redirect("/login");
  if (role && user.role !== role) redirect(dashboardByRole[user.role].href);

  return user;
}
