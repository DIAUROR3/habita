import "server-only";

import type { Prisma } from "@/generated/prisma/client";

export const publicPropertySelect = {
  id: true,
  title: true,
  description: true,
  imageUrl: true,
  city: true,
  zone: true,
  operationType: true,
  originalAmount: true,
  originalCurrency: true,
  exchangeRateIsIllustrative: true,
  priceUsd: true,
  priceBob: true,
  exchangeRate: true,
  exchangeRateAt: true,
  publishedAt: true,

  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },

  agent: {
    select: {
      name: true,
    },
  },
} satisfies Prisma.PropertySelect;

const propertyExtrasSelect = {
  surfaceM2: true,
  bedrooms: true,
  bathrooms: true,
  parkingSpaces: true,
  referenceAddress: true,
  latitude: true,
  longitude: true,
  amenities: {
    orderBy: { amenity: { name: "asc" } },
    select: { amenity: { select: { id: true, slug: true, name: true } } },
  },
} satisfies Prisma.PropertySelect;

export const publicPropertyDetailSelect = {
  ...publicPropertySelect,
  ...propertyExtrasSelect,
  agent: { select: { name: true, commercialPhone: true } },
} satisfies Prisma.PropertySelect;

export const privatePropertySelect = {
  ...publicPropertySelect,
  ...propertyExtrasSelect,

  status: true,
  agentId: true,
  categoryId: true,
  createdAt: true,
  updatedAt: true,

  reviews: {
    orderBy: {
      createdAt: "desc",
    },

    select: {
      id: true,
      previousStatus: true,
      newStatus: true,
      observations: true,
      createdAt: true,

      actor: {
        select: {
          name: true,
          role: true,
        },
      },
    },
  },
} satisfies Prisma.PropertySelect;