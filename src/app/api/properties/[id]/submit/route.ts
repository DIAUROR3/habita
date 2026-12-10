import { NextResponse } from "next/server";

import { requireRole } from "@/server/auth/authorization";
import { assertTrustedOrigin } from "@/server/security/origin";
import { handleApiError } from "@/server/http/errors";
import { validateInput } from "@/server/http/request";

import {
  propertyIdSchema,
} from "@/features/properties/property.schema";

import {
  submitProperty,
} from "@/server/properties/review.service";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: Request,
  context: RouteContext,
) {
  try {
    assertTrustedOrigin(request);

    const actor = await requireRole("AGENT");

    const { id } = await context.params;

    const propertyId = validateInput(
      propertyIdSchema,
      id,
    );

    const property = await submitProperty(
      actor,
      propertyId,
    );

    return NextResponse.json(
      {
        success: true,
        data: property,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
