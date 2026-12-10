import { NextResponse } from "next/server";

import { requireRole } from "@/server/auth/authorization";

import {
  getOfficialExchangeRate,
} from "@/server/exchange-rate/exchange-rate.service";

import {
  handleApiError,
} from "@/server/http/errors";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireRole("AGENT", "SUPERVISOR");

    const exchangeRate =
      await getOfficialExchangeRate();

    return NextResponse.json(
      {
        success: true,
        data: {
          rate: exchangeRate.rate.toFixed(6),
          currency: exchangeRate.currency,
          effectiveDate: exchangeRate.effectiveDate,
          validFrom: exchangeRate.validFrom,
          validUntil: exchangeRate.validUntil,
          source: exchangeRate.source,
          fetchedAt:
            exchangeRate.fetchedAt.toISOString(),
        },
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