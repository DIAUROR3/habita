import { NextResponse } from "next/server";

import {
  listCategories,
} from "@/server/categories/category.service";

import {
  handleApiError,
} from "@/server/http/errors";

export const runtime = "nodejs";

export async function GET() {
  try {
    const categories = await listCategories();

    return NextResponse.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    return handleApiError(error);
  }
}