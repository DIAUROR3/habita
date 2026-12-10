import "server-only";

import { prisma } from "@/server/db/prisma";
import { getSessionUserId } from "./session";
import { AppError } from "@/server/http/errors";
import type { Role } from "@/generated/prisma/enums";

export async function getCurrentUser() {
  const userId = await getSessionUserId();

  if (!userId) {
    return null;
  }

  return prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new AppError(
      401,
      "UNAUTHENTICATED",
      "Debes iniciar sesión",
    );
  }

  return user;
}

export async function requireRole(
  ...allowedRoles: Role[]
) {
  const user = await requireUser();

  if (!allowedRoles.includes(user.role)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "No tienes permisos para realizar esta operación",
    );
  }

  return user;
}