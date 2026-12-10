import "server-only";

import { z } from "zod";
import { AppError } from "./errors";

const DEFAULT_JSON_LIMIT_BYTES = 64 * 1024;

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
  maxBytes = DEFAULT_JSON_LIMIT_BYTES,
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
    body = await readBoundedJson(request, maxBytes);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      400,
      "INVALID_JSON",
      "El contenido JSON no es válido",
    );
  }

  return validateInput(schema, body);
}

async function readBoundedJson(request: Request, maxBytes: number): Promise<unknown> {
  const tooLarge = () => new AppError(413, "PAYLOAD_TOO_LARGE", "La solicitud supera el tamaño permitido");
  if (Number(request.headers.get("content-length")) > maxBytes) throw tooLarge();
  if (!request.body) throw new SyntaxError("Cuerpo vacío");

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => {});
        throw tooLarge();
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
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
