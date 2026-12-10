import "server-only";

import { prisma } from "@/server/db/prisma";
import { AppError } from "@/server/http/errors";

export async function listCategories() {
  return prisma.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function ensureCategoryExists(
  categoryId: string,
): Promise<void> {
  const category = await prisma.category.findUnique({
    where: {
      id: categoryId,
    },
    select: {
      id: true,
    },
  });

  if (!category) {
    throw new AppError(
      422,
      "INVALID_CATEGORY",
      "La categoría seleccionada no existe",
    );
  }
}