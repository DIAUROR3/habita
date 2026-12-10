import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { handleApiError } from "@/server/http/errors";

export async function GET() {
  try {
    const data = await prisma.amenity.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return handleApiError(error);
  }
}
