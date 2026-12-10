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

export const privatePropertySelect = {
  ...publicPropertySelect,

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