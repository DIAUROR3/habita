import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/server/http/errors";

import {
  exchangeRateResponseSchema,
} from "./exchange-rate.schema";

const REQUEST_TIMEOUT_MS = 5000;

function getBoliviaDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/La_Paz",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find(
    (part) => part.type === "year",
  )?.value;

  const month = parts.find(
    (part) => part.type === "month",
  )?.value;

  const day = parts.find(
    (part) => part.type === "day",
  )?.value;

  return `${year}-${month}-${day}`;
}

export async function getOfficialExchangeRate() {
  const apiUrl = process.env.EXCHANGE_RATE_API_URL;

  if (!apiUrl) {
    throw new Error(
      "EXCHANGE_RATE_API_URL is not configured",
    );
  }

  let body: unknown;

  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(
        REQUEST_TIMEOUT_MS,
      ),
    });

    if (!response.ok) {
      throw new Error(
        `Exchange rate API returned ${response.status}`,
      );
    }

    body = await response.json();
  } catch {
    throw new AppError(
      503,
      "EXCHANGE_RATE_UNAVAILABLE",
      "No se pudo consultar el tipo de cambio. Intenta nuevamente.",
    );
  }

  const result =
    exchangeRateResponseSchema.safeParse(body);

  if (!result.success) {
    throw new AppError(
      502,
      "INVALID_EXCHANGE_RATE",
      "El proveedor devolvió un tipo de cambio inválido",
    );
  }

  const official = result.data.tc_oficial;
  const today = getBoliviaDate();

  if (
    official.desactualizado ||
    today < official.vigencia_desde ||
    today > official.vigencia_hasta
  ) {
    throw new AppError(
      503,
      "EXCHANGE_RATE_EXPIRED",
      "El tipo de cambio disponible no está vigente",
    );
  }

  const rate = new Prisma.Decimal(
    official.valor,
  ).toDecimalPlaces(6);

  if (rate.lte(0)) {
    throw new AppError(
      502,
      "INVALID_EXCHANGE_RATE",
      "El tipo de cambio no es válido",
    );
  }

  return {
    rate,
    currency: official.moneda,
    effectiveDate: official.fecha,
    validFrom: official.vigencia_desde,
    validUntil: official.vigencia_hasta,
    source: official.fuente,
    fetchedAt: new Date(),
  };
}

export function convertUsdToBob(
  priceUsd: Prisma.Decimal,
  exchangeRate: Prisma.Decimal,
): Prisma.Decimal {
  return priceUsd
    .mul(exchangeRate)
    .toDecimalPlaces(
      2,
      Prisma.Decimal.ROUND_HALF_UP,
    );
}