import "server-only";

import bcrypt from "bcryptjs";

import { prisma } from "@/server/db/prisma";
import { AppError } from "@/server/http/errors";
import type { LoginInput } from "@/features/auth/auth.schema";

const dummyHash = bcrypt.hash(
  "habita-invalid-account-placeholder",
  12,
);

export async function authenticateUser(
  credentials: LoginInput,
) {
  const user = await prisma.user.findUnique({
    where: {
      email: credentials.email,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      passwordHash: true,
    },
  });

  const passwordHash =
    user?.passwordHash ?? (await dummyHash);

  const passwordMatches = await bcrypt.compare(
    credentials.password,
    passwordHash,
  );

  if (!user || !passwordMatches) {
    throw new AppError(
      401,
      "INVALID_CREDENTIALS",
      "Correo electrónico o contraseña incorrectos",
    );
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}