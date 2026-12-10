// Política comercial de HABITA. Los importes están expresados en USD.
export const commercialPriceLimits = {
  sale: { min: 1_000, max: 50_000_000 },
  monthlyRent: { min: 20, max: 100_000 },
  anticretico: { min: 500, max: 5_000_000 },
} as const;

export type Operation = keyof typeof commercialPriceLimits;

export const formatPriceLimit = new Intl.NumberFormat("es-BO");
