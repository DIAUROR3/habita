import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireDashboardUser } from "@/features/auth/dashboard-session";
import { propertyIdSchema } from "@/features/properties/property.schema";
import { SupervisorPropertyDetail } from "@/features/supervisor/supervisor-property-detail";

export const metadata: Metadata = { title: "Detalle de revisión" };

export default async function ReviewPropertyPage({ params }: PageProps<"/dashboard/supervisor/[id]">) {
  await requireDashboardUser("SUPERVISOR");
  const { id } = await params;
  if (!propertyIdSchema.safeParse(id).success) notFound();
  return <SupervisorPropertyDetail key={id} id={id} />;
}
