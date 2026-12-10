import "server-only";

import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/server/db/prisma";
import { AppError } from "@/server/http/errors";

import {
  ensureCategoryExists,
} from "@/server/categories/category.service";

import {
  getOfficialExchangeRate,
} from "@/server/exchange-rate/exchange-rate.service";

import {
  privatePropertySelect,
  publicPropertySelect,
  publicPropertyDetailSelect,
} from "./property.select";

import type {
  CreatePropertyInput,
  UpdatePropertyInput,
  PropertyQuery,
} from "@/features/properties/property.schema";

import { commercialPriceMessage } from "@/features/properties/commercial-policy";
import { calculatePropertyAmounts, isCommercialPrice } from "./property-pricing";
import type { OperationType, PropertyCurrency, Role } from "@/generated/prisma/enums";

type PropertyActor = {
  id: string;
  role: Role;
};

const MAX_PRICE = new Prisma.Decimal(
  "999999999999.99",
);

// ============================================
// VALIDACIONES INTERNAS
// ============================================

function assertAgent(actor: PropertyActor): void {
  if (actor.role !== "AGENT") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Esta operación está reservada para agentes",
    );
  }
}

function validateConvertedPrice(
  price: Prisma.Decimal,
): void {
  if (price.lte(0) || price.gt(MAX_PRICE)) {
    throw new AppError(
      422,
      "INVALID_CONVERTED_PRICE",
      "El precio convertido supera los límites permitidos",
    );
  }
}

function validateCommercialPrice(operation: OperationType, amount: Prisma.Decimal, currency: PropertyCurrency, rate: Prisma.Decimal) {
  if (!isCommercialPrice(operation, amount, currency, rate)) {
    throw new AppError(422, "COMMERCIAL_PRICE_OUT_OF_RANGE", commercialPriceMessage(operation));
  }
}

async function priceProperty(operation: OperationType, amount: Prisma.Decimal, currency: PropertyCurrency) {
  if (currency === "USD") validateCommercialPrice(operation, amount, currency, new Prisma.Decimal(1));
  const exchange = await getOfficialExchangeRate();
  if (currency === "BOB") validateCommercialPrice(operation, amount, currency, exchange.rate);
  const prices = calculatePropertyAmounts(amount, currency, exchange.rate);

  validateConvertedPrice(prices.priceUsd);
  validateConvertedPrice(prices.priceBob);

  return {
    ...prices,
    originalAmount: amount,
    originalCurrency: currency,
    exchangeRate: exchange.rate,
    exchangeRateAt: exchange.fetchedAt,
    exchangeRateIsIllustrative: false,
  };
}

async function validateAmenities(tx: Prisma.TransactionClient, ids: string[]) {
  if (ids.length === 0) return;
  const count = await tx.amenity.count({ where: { id: { in: ids } } });
  if (count !== ids.length) {
    throw new AppError(422, "INVALID_AMENITIES", "Uno o más servicios seleccionados no existen");
  }
}

function extrasData({ surfaceM2, bedrooms, bathrooms, parkingSpaces, referenceAddress, latitude, longitude }: CreatePropertyInput | UpdatePropertyInput) {
  return { surfaceM2, bedrooms, bathrooms, parkingSpaces, referenceAddress, latitude, longitude };
}

function getPrivateScope(
  actor: PropertyActor,
): Prisma.PropertyWhereInput {
  if (actor.role === "AGENT") {
    return {
      deletedAt: null,
      agentId: actor.id,
    };
  }

  if (actor.role === "SUPERVISOR") {
    return {
      deletedAt: null,
      status: {
        in: [
          "IN_REVIEW",
          "RETURNED",
          "APPROVED",
        ],
      },
    };
  }

  throw new AppError(
    403,
    "FORBIDDEN",
    "No tienes permisos para consultar propiedades",
  );
}

function getSearchFilters(
  query: PropertyQuery,
): Prisma.PropertyWhereInput {
  return {
    ...(query.search
      ? {
          OR: [
            {
              title: {
                contains: query.search,
                mode: "insensitive",
              },
            },
            {
              description: {
                contains: query.search,
                mode: "insensitive",
              },
            },
            {
              zone: {
                contains: query.search,
                mode: "insensitive",
              },
            },
          ],
        }
      : {}),

    ...(query.city
      ? {
          city: {
            equals: query.city,
            mode: "insensitive",
          },
        }
      : {}),

    ...(query.operationType ? { operationType: query.operationType } : {}),

    ...(query.categoryId
      ? {
          categoryId: query.categoryId,
        }
      : {}),
  };
}

function propertyNotFound(): AppError {
  return new AppError(
    404,
    "PROPERTY_NOT_FOUND",
    "La propiedad no existe o no está disponible",
  );
}

function propertyConflict(): AppError {
  return new AppError(
    409,
    "PROPERTY_CONFLICT",
    "La propiedad cambió de estado o fue modificada. Actualiza la información.",
  );
}

// ============================================
// CREAR PROPIEDAD
// ============================================

export async function createProperty(
  actor: PropertyActor,
  input: CreatePropertyInput,
) {
  assertAgent(actor);

  await ensureCategoryExists(input.categoryId);

  const operationType = input.operationType ?? "SALE";
  const originalAmount = input.originalAmount ?? input.priceUsd;
  if (originalAmount === undefined) throw new AppError(422, "MISSING_PRICE", "Indica el monto de origen");
  const prices = await priceProperty(operationType, new Prisma.Decimal(originalAmount), input.originalCurrency ?? "USD");

  return prisma.$transaction(async (tx) => {
    const amenityIds = input.amenityIds ?? [];
    await validateAmenities(tx, amenityIds);
    const property = await tx.property.create({
      data: {
        title: input.title,
        description: input.description,
        city: input.city,
        zone: input.zone,
        imageUrl: input.imageUrl ?? null,

        categoryId: input.categoryId,
        agentId: actor.id,

        operationType,
        ...prices,
        ...extrasData(input),
        amenities: { create: amenityIds.map((amenityId) => ({ amenityId })) },

        status: "DRAFT",
      },
      select: {
        id: true,
      },
    });

    await tx.reviewHistory.create({
      data: {
        propertyId: property.id,
        actorId: actor.id,
        previousStatus: null,
        newStatus: "DRAFT",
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
// LISTAR PROPIEDADES PRIVADAS
// ============================================

export async function listPrivateProperties(
  actor: PropertyActor,
  query: PropertyQuery,
) {
  const where: Prisma.PropertyWhereInput = {
    AND: [
      getPrivateScope(actor),
      getSearchFilters(query),
      ...(query.status
        ? [{ status: query.status }]
        : []),
    ],
  };

  const [items, total] = await prisma.$transaction([
    prisma.property.findMany({
      where,
      select: privatePropertySelect,
      orderBy: [
        { updatedAt: "desc" },
        { id: "desc" },
      ],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),

    prisma.property.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// ============================================
// CONSULTAR PROPIEDAD PRIVADA
// ============================================

export async function getPrivateProperty(
  actor: PropertyActor,
  propertyId: string,
) {
  const property = await prisma.property.findFirst({
    where: {
      id: propertyId,
      ...getPrivateScope(actor),
    },
    select: privatePropertySelect,
  });

  if (!property) {
    throw propertyNotFound();
  }

  return property;
}

// ============================================
// EDITAR PROPIEDAD
// ============================================

export async function updateProperty(
  actor: PropertyActor,
  propertyId: string,
  input: UpdatePropertyInput,
) {
  assertAgent(actor);

  const existing = await getPrivateProperty(
    actor,
    propertyId,
  );

  if (
    existing.status !== "DRAFT" &&
    existing.status !== "RETURNED"
  ) {
    throw new AppError(
      409,
      "INVALID_PROPERTY_STATUS",
      "Solo puedes editar borradores o propiedades devueltas",
    );
  }

  if (input.categoryId !== undefined) {
    await ensureCategoryExists(input.categoryId);
  }

  const data: Prisma.PropertyUncheckedUpdateInput = {
    updatedAt: new Date(Math.max(Date.now(), existing.updatedAt.getTime() + 1)),
    ...extrasData(input),
    ...(input.title !== undefined
      ? { title: input.title }
      : {}),

    ...(input.description !== undefined
      ? { description: input.description }
      : {}),

    ...(input.city !== undefined
      ? { city: input.city }
      : {}),

    ...(input.zone !== undefined
      ? { zone: input.zone }
      : {}),

    ...(input.imageUrl !== undefined
      ? { imageUrl: input.imageUrl }
      : {}),

    ...(input.categoryId !== undefined
      ? { categoryId: input.categoryId }
      : {}),
  };

  const operation = input.operationType ?? existing.operationType;
  const legacyAmount = input.priceUsd === undefined ? null : new Prisma.Decimal(input.priceUsd);
  const changesLegacyPrice = legacyAmount !== null && !legacyAmount.eq(existing.priceUsd);
  const amount = input.originalAmount !== undefined ? new Prisma.Decimal(input.originalAmount)
    : changesLegacyPrice ? legacyAmount : existing.originalAmount;
  const currency = input.originalCurrency ?? (changesLegacyPrice ? "USD" : existing.originalCurrency);
  const priceChanged = !amount.eq(existing.originalAmount) || currency !== existing.originalCurrency;

  if (priceChanged) {
    Object.assign(data, await priceProperty(operation, amount, currency));
  } else if (operation !== existing.operationType) {
    validateCommercialPrice(operation, existing.originalAmount, existing.originalCurrency, existing.exchangeRate);
  }

  if (input.operationType !== undefined) data.operationType = operation;

  return prisma.$transaction(async (tx) => {
    const result = await tx.property.updateMany({
      where: {
        id: propertyId,
        agentId: actor.id,
        deletedAt: null,
        status: existing.status,
        updatedAt: existing.updatedAt,
      },
      data,
    });

    if (result.count !== 1) {
      throw propertyConflict();
    }

    if (input.amenityIds !== undefined) {
      await validateAmenities(tx, input.amenityIds);
      await tx.propertyAmenity.deleteMany({ where: { propertyId } });
      if (input.amenityIds.length) {
        await tx.propertyAmenity.createMany({
          data: input.amenityIds.map((amenityId) => ({ propertyId, amenityId })),
        });
      }
    }

    return tx.property.findUniqueOrThrow({
      where: {
        id: propertyId,
      },
      select: privatePropertySelect,
    });
  });
}

// ============================================
// ELIMINACIÓN LÓGICA
// ============================================

export async function deleteProperty(
  actor: PropertyActor,
  propertyId: string,
) {
  assertAgent(actor);

  const existing = await getPrivateProperty(
    actor,
    propertyId,
  );

  if (existing.status !== "DRAFT") {
    throw new AppError(
      409,
      "INVALID_PROPERTY_STATUS",
      "Solo puedes eliminar propiedades en borrador",
    );
  }

  const result = await prisma.property.updateMany({
    where: {
      id: propertyId,
      agentId: actor.id,
      status: "DRAFT",
      deletedAt: null,
      updatedAt: existing.updatedAt,
    },
    data: {
      deletedAt: new Date(),
    },
  });

  if (result.count !== 1) {
    throw propertyConflict();
  }

  return {
    id: propertyId,
    deleted: true,
  };
}

// ============================================
// CATÁLOGO PÚBLICO
// ============================================

const publishedPropertyScope = {
  status: "APPROVED",
  deletedAt: null,
  publishedAt: { not: null },
} satisfies Prisma.PropertyWhereInput;

export async function listPublicCities() {
  const cities = await prisma.property.groupBy({
    by: ["city"],
    where: publishedPropertyScope,
    orderBy: { city: "asc" },
  });

  const uniqueCities = new Map<string, string>();
  for (const { city } of cities) {
    const key = city.toLocaleLowerCase("es-BO");
    if (!uniqueCities.has(key)) uniqueCities.set(key, city);
  }
  return [...uniqueCities.values()];
}

const catalogPropertySelect = {
  ...publicPropertySelect,
  surfaceM2: true,
  bedrooms: true,
  bathrooms: true,
} satisfies Prisma.PropertySelect;

export function listPublicCatalogProperties(query: PropertyQuery) {
  return listPublishedProperties(query, catalogPropertySelect, true);
}

export function listPublicProperties(query: PropertyQuery, { titleOnly = false }: { titleOnly?: boolean } = {}) {
  return listPublishedProperties(query, publicPropertySelect, titleOnly);
}

export function listFeaturedProperties() {
  return prisma.property.findMany({
    where: publishedPropertyScope,
    select: catalogPropertySelect,
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: 4,
  });
}

async function listPublishedProperties<T extends Prisma.PropertySelect>(query: PropertyQuery, select: T, titleOnly: boolean) {
  const where: Prisma.PropertyWhereInput = {
    ...publishedPropertyScope,
    ...getSearchFilters(titleOnly ? { ...query, search: "" } : query),
    ...(titleOnly && query.search
      ? { title: { contains: query.search, mode: "insensitive" } }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.property.findMany({
      where,
      select,
      orderBy: [
        { publishedAt: "desc" },
        { id: "desc" },
      ],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),

    prisma.property.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// ============================================
// DETALLE PÚBLICO
// ============================================

export async function getPublicProperty(
  propertyId: string,
) {
  const property = await prisma.property.findFirst({
    where: {
      id: propertyId,
      ...publishedPropertyScope,
    },
    select: publicPropertyDetailSelect,
  });

  if (!property) {
    throw propertyNotFound();
  }

  return property;
}