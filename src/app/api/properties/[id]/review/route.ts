import { NextResponse } from "next/server";

import { requireRole } from "@/server/auth/authorization";
import { assertTrustedOrigin } from "@/server/security/origin";
import { handleApiError } from "@/server/http/errors";

import {
  readJson,
  validateInput,
} from "@/server/http/request";

import {
  propertyIdSchema,
} from "@/features/properties/property.schema";

import {
  reviewPropertySchema,
} from "@/features/properties/review.schema";

import {
  reviewProperty,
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

    const actor = await requireRole("SUPERVISOR");

    const { id } = await context.params;

    const propertyId = validateInput(
      propertyIdSchema,
      id,
    );

    const input = await readJson(
      request,
      reviewPropertySchema,
    );

    const property = await reviewProperty(
      actor,
      propertyId,
      input,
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
