import { redirect } from "next/navigation";
import { dashboardByRole, requireDashboardUser } from "@/features/auth/dashboard-session";

export default async function DashboardPage() {
  const user = await requireDashboardUser();
  redirect(dashboardByRole[user.role].href);
}
