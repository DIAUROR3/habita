import "server-only";

import { prisma } from "@/server/db/prisma";
import { AppError } from "@/server/http/errors";

import type {
  Role,
  PropertyStatus,
} from "@/generated/prisma/enums";

import type {
  ReviewPropertyInput,
} from "@/features/properties/review.schema";

import {
  privatePropertySelect,
} from "./property.select";

type ReviewActor = {
  id: string;
  role: Role;
};

function transitionConflict(): AppError {
  return new AppError(
    409,
    "PROPERTY_CONFLICT",
    "La propiedad fue modificada. Actualiza la información.",
  );
}

// ============================================
// ENVIAR A REVISIÓN
// ============================================

export async function submitProperty(
  actor: ReviewActor,
  propertyId: string,
) {
  if (actor.role !== "AGENT") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Solo los agentes pueden enviar propiedades",
    );
  }

  return prisma.$transaction(async (tx) => {
    const property = await tx.property.findFirst({
      where: {
        id: propertyId,
        agentId: actor.id,
        deletedAt: null,
      },
      select: {
        id: true,
        status: true,
        updatedAt: true,
      },
    });

    if (!property) {
      throw new AppError(
        404,
        "PROPERTY_NOT_FOUND",
        "La propiedad no existe o no está disponible",
      );
    }

    if (
      property.status !== "DRAFT" &&
      property.status !== "RETURNED"
    ) {
      throw new AppError(
        409,
        "INVALID_PROPERTY_STATUS",
        "Solo puedes enviar borradores o propiedades devueltas",
      );
    }

    const result = await tx.property.updateMany({
      where: {
        id: property.id,
        agentId: actor.id,
        status: property.status,
        updatedAt: property.updatedAt,
        deletedAt: null,
      },
      data: {
        status: "IN_REVIEW",
      },
    });

    if (result.count !== 1) {
      throw transitionConflict();
    }

    await tx.reviewHistory.create({
      data: {
        propertyId: property.id,
        actorId: actor.id,
        previousStatus: property.status,
        newStatus: "IN_REVIEW",
      },
    });

    return tx.property.findUniqueOrThrow({
      where: {
        id: property.id,
      },
      select: privatePropertySelect,
    });
  });
}

// ============================================
// APROBAR O DEVOLVER
// ============================================

export async function reviewProperty(
  actor: ReviewActor,
  propertyId: string,
  input: ReviewPropertyInput,
) {
  if (actor.role !== "SUPERVISOR") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Solo los supervisores pueden revisar propiedades",
    );
  }

  return prisma.$transaction(async (tx) => {
    const property = await tx.property.findFirst({
      where: {
        id: propertyId,
        deletedAt: null,
        status: {
          in: [
            "IN_REVIEW",
            "RETURNED",
            "APPROVED",
          ],
        },
      },
      select: {
        id: true,
        status: true,
        updatedAt: true,
      },
    });

    if (!property) {
      throw new AppError(
        404,
        "PROPERTY_NOT_FOUND",
        "La propiedad no existe o no está disponible",
      );
    }

    if (property.status !== "IN_REVIEW") {
      throw new AppError(
        409,
        "INVALID_PROPERTY_STATUS",
        "La propiedad no está pendiente de revisión",
      );
    }

    const newStatus: PropertyStatus =
      input.action === "APPROVE"
        ? "APPROVED"
        : "RETURNED";

    const result = await tx.property.updateMany({
      where: {
        id: property.id,
        status: "IN_REVIEW",
        updatedAt: property.updatedAt,
        deletedAt: null,
      },
      data: {
        status: newStatus,

        publishedAt:
          newStatus === "APPROVED"
            ? new Date()
            : null,
      },
    });

    if (result.count !== 1) {
      throw transitionConflict();
    }

    await tx.reviewHistory.create({
      data: {
        propertyId: property.id,
        actorId: actor.id,
        previousStatus: "IN_REVIEW",
        newStatus,
        observations:
          input.observations || null,
      },
    });

    return tx.property.findUniqueOrThrow({
      where: {
        id: property.id,
      },
      select: privatePropertySelect,
    });
  });
}
