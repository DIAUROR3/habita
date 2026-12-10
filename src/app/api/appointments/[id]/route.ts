import { NextResponse } from "next/server";
import { appointmentActionSchema } from "@/features/appointments/appointment.schema";
import { propertyIdSchema } from "@/features/properties/property.schema";
import { transitionAppointment } from "@/server/appointments/appointment.service";
import { requireRole } from "@/server/auth/authorization";
import { handleApiError } from "@/server/http/errors";
import { readJson, validateInput } from "@/server/http/request";
import { assertTrustedOrigin } from "@/server/security/origin";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertTrustedOrigin(request);
    const actor = await requireRole("AGENT");
    const id = validateInput(propertyIdSchema, (await params).id);
    const { action } = await readJson(request, appointmentActionSchema, 1024);
    await transitionAppointment(actor.id, id, action);
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error);
  }
}
