import { requireDashboardUser } from "@/features/auth/dashboard-session";
import { PropertyFeedback } from "@/features/properties/property-feedback";

export default async function SupervisorLayout({ children }: LayoutProps<"/dashboard/supervisor">) {
  await requireDashboardUser("SUPERVISOR");
  return <PropertyFeedback>{children}</PropertyFeedback>;
}
