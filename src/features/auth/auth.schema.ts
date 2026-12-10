import { z } from "zod";

export const loginSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .email("Ingresa un correo electrónico válido"),

  password: z
    .string()
    .min(1, "La contraseña es obligatoria")
    .max(72)
    .refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      "La contraseña supera la longitud permitida",
    ),
});

export type LoginInput = z.infer<typeof loginSchema>;