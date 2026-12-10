import { NextResponse } from "next/server";

import { handleApiError } from "@/server/http/errors";
import { validateInput } from "@/server/http/request";
import { propertyIdSchema } from "@/features/properties/property.schema";
import { getPublicProperty } from "@/server/properties/property.service";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  try {
    const { id } = await context.params;

    const propertyId = validateInput(
      propertyIdSchema,
      id,
    );

    const property = await getPublicProperty(
      propertyId,
    );

    return NextResponse.json({
      success: true,
      data: property,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
