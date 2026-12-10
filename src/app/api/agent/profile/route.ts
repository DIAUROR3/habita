import { NextResponse } from "next/server";
import { requireRole } from "@/server/auth/authorization";
import { commercialProfileSchema } from "@/features/auth/commercial-profile";
import { prisma } from "@/server/db/prisma";
import { handleApiError } from "@/server/http/errors";
import { readJson } from "@/server/http/request";
import { assertTrustedOrigin } from "@/server/security/origin";

export async function PATCH(request: Request) {
  try {
    assertTrustedOrigin(request);
    const agent = await requireRole("AGENT");
    const { commercialPhone } = await readJson(request, commercialProfileSchema);
    const data = await prisma.user.update({
      where: { id: agent.id, role: "AGENT" },
      data: { commercialPhone },
      select: { commercialPhone: true },
    });
    return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error);
  }
}
