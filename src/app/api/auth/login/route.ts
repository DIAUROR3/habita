import { NextResponse } from "next/server";

import { loginSchema } from "@/features/auth/auth.schema";
import { authenticateUser } from "@/server/auth/auth.service";

import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/server/auth/session";

import { assertTrustedOrigin } from "@/server/security/origin";

import {
  checkLoginRateLimit,
  clearLoginRateLimit,
} from "@/server/security/rate-limit";

import {
  AppError,
  handleApiError,
} from "@/server/http/errors";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertTrustedOrigin(request);

    const contentType =
      request.headers.get("content-type") ?? "";

    if (
      contentType.split(";")[0].trim().toLowerCase() !==
      "application/json"
    ) {
      throw new AppError(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        "Se requiere contenido JSON",
      );
    }

    const body = await request.json().catch(() => {
      throw new AppError(
        400,
        "INVALID_JSON",
        "El contenido JSON no es válido",
      );
    });

    const result = loginSchema.safeParse(body);

    if (!result.success) {
      throw new AppError(
        422,
        "VALIDATION_ERROR",
        "Revisa el correo electrónico y la contraseña",
      );
    }

    checkLoginRateLimit(result.data.email);

    const user = await authenticateUser(result.data);

    const { token, session } = await createSessionToken(user.id);

    clearLoginRateLimit(result.data.email);

    const response = NextResponse.json(
      {
        success: true,
        data: user,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );

    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      { ...sessionCookieOptions, expires: new Date(session.expiresAt * 1000) },
    );

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}