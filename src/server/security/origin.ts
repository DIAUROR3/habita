import "server-only";

import { AppError } from "@/server/http/errors";

export function assertTrustedOrigin(request: Request): void {
  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error("APP_URL is not configured");
  }

  const expectedOrigin = new URL(appUrl).origin;
  const requestOrigin = request.headers.get("origin");

  if (!requestOrigin || requestOrigin !== expectedOrigin) {
    throw new AppError(
      403,
      "UNTRUSTED_ORIGIN",
      "El origen de la solicitud no está autorizado",
    );
  }
}