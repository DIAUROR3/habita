import { NextResponse } from "next/server";
import { requireUser } from "@/server/auth/authorization";
import { getSession, renewSessionToken, SESSION_COOKIE_NAME, sessionCookieOptions, sessionTiming } from "@/server/auth/session";
import { AppError, handleApiError } from "@/server/http/errors";
import { assertTrustedOrigin } from "@/server/security/origin";

const headers = { "Cache-Control": "no-store" };

async function authenticatedSession() {
  const session = await getSession();
  if (!session) throw new AppError(401, "UNAUTHENTICATED", "Debes iniciar sesión");
  await requireUser();
  return session;
}

export async function GET() {
  try {
    const session = await authenticatedSession();
    return NextResponse.json({ success: true, data: sessionTiming(session) }, { headers });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertTrustedOrigin(request);
    const session = await authenticatedSession();
    const renewal = await renewSessionToken(session);
    if (!renewal) throw new AppError(401, "SESSION_EXPIRED", "La sesión expiró");

    const response = NextResponse.json({ success: true, data: sessionTiming(renewal.session) }, { headers });
    response.cookies.set(SESSION_COOKIE_NAME, renewal.token, {
      ...sessionCookieOptions,
      expires: new Date(renewal.session.expiresAt * 1000),
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
