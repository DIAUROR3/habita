import { NextResponse } from "next/server";

import {
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/server/auth/session";

import { assertTrustedOrigin } from "@/server/security/origin";
import { handleApiError } from "@/server/http/errors";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertTrustedOrigin(request);

    const response = NextResponse.json(
      {
        success: true,
        message: "Sesión cerrada correctamente",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );

    response.cookies.set(
      SESSION_COOKIE_NAME,
      "",
      {
        ...sessionCookieOptions,
        maxAge: 0,
        expires: new Date(0),
      },
    );

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}