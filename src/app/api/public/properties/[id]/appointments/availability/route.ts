import { NextResponse } from "next/server";
import { z } from "zod";
import { propertyIdSchema } from "@/features/properties/property.schema";
import { getAppointmentAvailability } from "@/server/appointments/appointment.service";
import { handleApiError } from "@/server/http/errors";
import { readQuery, validateInput } from "@/server/http/request";

const availabilityQuery = z.object({ date: z.iso.date("Selecciona una fecha válida") });

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = validateInput(propertyIdSchema, (await params).id);
    const { date } = readQuery(request, availabilityQuery);
    const data = await getAppointmentAvailability(id, date);
    return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error);
  }
}
