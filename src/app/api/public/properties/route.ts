import { NextResponse } from "next/server";

import {
  handleApiError,
} from "@/server/http/errors";

import {
  readQuery,
} from "@/server/http/request";

import {
  propertyQuerySchema,
} from "@/features/properties/property.schema";

import {
  listPublicProperties,
} from "@/server/properties/property.service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const query = readQuery(
      request,
      propertyQuerySchema,
    );

    const data = await listPublicProperties(query);

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    return handleApiError(error);
  }
}