import { PropertyFeedback } from "@/features/properties/property-feedback";
import { requireDashboardUser } from "@/features/auth/dashboard-session";

export default async function AgentLayout({ children }: LayoutProps<"/dashboard/agente">) {
  await requireDashboardUser("AGENT");
  return <PropertyFeedback>{children}</PropertyFeedback>;
}
