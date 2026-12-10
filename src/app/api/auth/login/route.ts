import { NextResponse } from "next/server";

import { loginSchema } from "@/features/auth/auth.schema";
import { authenticateUser } from "@/server/auth/auth.service";

import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/server/auth/session";

import { assertTrustedOrigin } from "@/server/security/origin";
import { readJson } from "@/server/http/request";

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

    const input = await readJson(request, loginSchema, 4096).catch((error: unknown) => {
      if (error instanceof AppError && error.code === "VALIDATION_ERROR") {
        throw new AppError(422, "VALIDATION_ERROR", "Revisa el correo electrónico y la contraseña");
      }
      throw error;
    });

    checkLoginRateLimit(input.email);

    const user = await authenticateUser(input);

    const { token, session } = await createSessionToken(user.id);

    clearLoginRateLimit(input.email);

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
