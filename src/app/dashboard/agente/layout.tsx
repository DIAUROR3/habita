import { AgentFeedback } from "@/features/agent/agent-feedback";
import { requireDashboardUser } from "@/features/auth/dashboard-session";

export default async function AgentLayout({ children }: LayoutProps<"/dashboard/agente">) {
  await requireDashboardUser("AGENT");
  return <AgentFeedback>{children}</AgentFeedback>;
}
