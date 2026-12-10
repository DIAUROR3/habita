import { NextResponse } from "next/server";

import { requireUser } from "@/server/auth/authorization";
import { handleApiError } from "@/server/http/errors";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();

    return NextResponse.json(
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
  } catch (error) {
    return handleApiError(error);
  }
}