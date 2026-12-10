import "server-only";

import { z } from "zod";

export const exchangeRateResponseSchema = z.object({
  tc_oficial: z.object({
    valor: z.number().finite().positive().max(999999),
    moneda: z.literal("USD/BOB"),
    fecha: z.iso.date(),
    vigencia_desde: z.iso.date(),
    vigencia_hasta: z.iso.date(),
    desactualizado: z.boolean(),
    fuente: z.string().min(1),
  }),
});

export type ExchangeRateResponse = z.infer<
  typeof exchangeRateResponseSchema
>;