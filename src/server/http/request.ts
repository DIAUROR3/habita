import "server-only";

import { z } from "zod";
import { AppError } from "./errors";

export function validateInput<T>(
  schema: z.ZodType<T>,
  input: unknown,
): T {
  const result = schema.safeParse(input);

  if (!result.success) {
    const issue = result.error.issues[0];

    const field = issue?.path.join(".");

    throw new AppError(
      422,
      "VALIDATION_ERROR",
      field
        ? `${field}: ${issue.message}`
        : issue?.message ?? "Datos inválidos",
    );
  }

  return result.data;
}

export async function readJson<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<T> {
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

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new AppError(
      400,
      "INVALID_JSON",
      "El contenido JSON no es válido",
    );
  }

  return validateInput(schema, body);
}

export function readQuery<T>(
  request: Request,
  schema: z.ZodType<T>,
): T {
  const url = new URL(request.url);

  return validateInput(
    schema,
    Object.fromEntries(url.searchParams),
  );
}