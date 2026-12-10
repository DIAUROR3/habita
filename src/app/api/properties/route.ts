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
  readQuery,
} from "@/server/http/request";

import {
  createPropertySchema,
  propertyQuerySchema,
} from "@/features/properties/property.schema";

import {
  createProperty,
  listPrivateProperties,
} from "@/server/properties/property.service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const actor = await requireRole(
      "AGENT",
      "SUPERVISOR",
    );

    const query = readQuery(
      request,
      propertyQuerySchema,
    );

    const data = await listPrivateProperties(
      actor,
      query,
    );

    return NextResponse.json(
      {
        success: true,
        data,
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

export async function POST(request: Request) {
  try {
    assertTrustedOrigin(request);

    const actor = await requireRole("AGENT");

    const input = await readJson(
      request,
      createPropertySchema,
    );

    const property = await createProperty(
      actor,
      input,
    );

    return NextResponse.json(
      {
        success: true,
        data: property,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
          Location: `/api/properties/${property.id}`,
        },
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}