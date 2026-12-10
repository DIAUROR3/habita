import { NextResponse } from "next/server";
import { appointmentRequestSchema } from "@/features/appointments/appointment.schema";
import { propertyIdSchema } from "@/features/properties/property.schema";
import { requestAppointment } from "@/server/appointments/appointment.service";
import { limitAppointmentContact, limitPublicAppointment } from "@/server/appointments/appointment-rate-limit";
import { handleApiError } from "@/server/http/errors";
import { readJson, validateInput } from "@/server/http/request";
import { assertTrustedOrigin } from "@/server/security/origin";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertTrustedOrigin(request);
    limitPublicAppointment();
    const id = validateInput(propertyIdSchema, (await params).id).toLowerCase();
    limitPublicAppointment(id);
    const input = await readJson(request, appointmentRequestSchema, 8192);

    if (!input.website?.trim()) {
      limitAppointmentContact(input.visitorEmail, input.visitorPhone);
      await requestAppointment(id, input);
    }

    // La misma respuesta cubre una nueva solicitud, un duplicado o el señuelo antispam.
    return NextResponse.json({ success: true }, { status: 202, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error);
  }
}
