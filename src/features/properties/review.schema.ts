import { z } from "zod";

export const reviewPropertySchema =
  z.discriminatedUnion("action", [
    z.strictObject({
      action: z.literal("APPROVE"),

      observations: z
        .string()
        .trim()
        .max(2000)
        .optional(),
    }),

    z.strictObject({
      action: z.literal("RETURN"),

      observations: z
        .string()
        .trim()
        .min(
          5,
          "Debes indicar el motivo de la devolución",
        )
        .max(2000),
    }),
  ]);

export type ReviewPropertyInput = z.infer<
  typeof reviewPropertySchema
>;
