import type { OperationType, PropertyCurrency, PropertyStatus, Role } from "@/generated/prisma/enums";

export const agentPath = "/dashboard/agente";
export const supervisorPath = "/dashboard/supervisor";

export const statusLabels = {
  DRAFT: "Borrador",
  IN_REVIEW: "En revisión",
  RETURNED: "Devuelta",
  APPROVED: "Aprobada",
} satisfies Record<PropertyStatus, string>;

export const propertyStatuses = Object.keys(statusLabels) as PropertyStatus[];

export type Amenity = { id: string; name: string; slug: string };

export type Category = { id: string; name: string; slug: string };

type Review = {
  id: string;
  previousStatus: PropertyStatus | null;
  newStatus: PropertyStatus;
  observations: string | null;
  createdAt: string;
  actor: { name: string; role: Role };
};

export type PrivateProperty = {
  id: string;
  categoryId: string;
  category: Category;
  agent: { name: string };
  title: string;
  description: string;
  imageUrl: string | null;
  city: string;
  zone: string;
  status: PropertyStatus;
  surfaceM2: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  parkingSpaces: number | null;
  referenceAddress: string | null;
  latitude: string | null;
  longitude: string | null;
  amenities: { amenity: Amenity }[];
  operationType: OperationType;
  originalCurrency: PropertyCurrency;
  originalAmount: string;
  exchangeRateIsIllustrative: boolean;
  priceUsd: string;
  priceBob: string;
  exchangeRate: string;
  exchangeRateAt: string;
  publishedAt: string | null;
  updatedAt: string;
  reviews: Review[];
};

export type PropertyList = {
  items: PrivateProperty[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type ExchangeRate = { rate: string; currency: "BOB"; effectiveDate: string };

export class PropertyApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

export async function requestData<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...options, cache: "no-store" });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new PropertyApiError(response.status, result.error?.code ?? "", result.error?.message ?? "No se pudo completar la solicitud.");
  }
  return result.data;
}

export function errorMessage(error: unknown) {
  if (error instanceof PropertyApiError) {
    if (error.status === 401) return "Tu sesión terminó. Vuelve a iniciar sesión.";
    if (error.status === 404) return "La propiedad no está disponible o no pertenece a tu cuenta.";
    return error.message;
  }
  return "No pudimos conectar con HABITA. Inténtalo de nuevo.";
}

export const formatAmount = new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatRate = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 6 });
export const formatDate = new Intl.DateTimeFormat("es-BO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/La_Paz" });

export function editable(status: PropertyStatus) {
  return status === "DRAFT" || status === "RETURNED";
}
