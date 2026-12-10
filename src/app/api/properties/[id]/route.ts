import { NextResponse } from "next/server";

import {
  requireRole,
} from "@/server/auth/authorization";

import {
  assertTrustedOrigin,
} from "@/server/security/origin";

import {
  handleApiError,
} from "@/server/http/errors";

import {
  readJson,
  validateInput,
} from "@/server/http/request";

import {
  propertyIdSchema,
  updatePropertySchema,
} from "@/features/properties/property.schema";

import {
  getPrivateProperty,
  updateProperty,
  deleteProperty,
} from "@/server/properties/property.service";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

const headers = {
  "Cache-Control": "no-store",
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  try {
    const actor = await requireRole(
      "AGENT",
      "SUPERVISOR",
    );

    const { id } = await context.params;

    const propertyId = validateInput(
      propertyIdSchema,
      id,
    );

    const property = await getPrivateProperty(
      actor,
      propertyId,
    );

    return NextResponse.json(
      {
        success: true,
        data: property,
      },
      { headers },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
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

    const input = await readJson(
      request,
      updatePropertySchema,
    );

    const property = await updateProperty(
      actor,
      propertyId,
      input,
    );

    return NextResponse.json(
      {
        success: true,
        data: property,
      },
      { headers },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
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

    const result = await deleteProperty(
      actor,
      propertyId,
    );

    return NextResponse.json(
      {
        success: true,
        data: result,
      },
      { headers },
    );
  } catch (error) {
    return handleApiError(error);
  }
}