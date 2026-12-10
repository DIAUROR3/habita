import type { Metadata } from "next";
import { AgentPropertyEditor } from "@/features/agent/property-editor";
import { requireDashboardUser } from "@/features/auth/dashboard-session";

export const metadata: Metadata = { title: "Nueva propiedad" };

export default async function CreatePropertyPage() {
  await requireDashboardUser("AGENT");
  return <AgentPropertyEditor />;
}
