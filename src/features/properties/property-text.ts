import { z } from "zod";

export const propertyTextLimits = {
  title: { min: 8, max: 100, letters: 3, label: "El título" },
  description: { min: 30, max: 3000, letters: 10, label: "La descripción" },
  city: { min: 2, max: 60, letters: 2, label: "La ciudad" },
  zone: { min: 2, max: 80, letters: 1, label: "La zona" },
  referenceAddress: { min: 3, max: 200, letters: 2, label: "La dirección referencial" },
} as const;

export type PropertyTextField = keyof typeof propertyTextLimits;

export function normalizePropertyText(value: string, field: PropertyTextField) {
  const text = value.normalize("NFC");
  if (field !== "description") return text.replace(/\s+/gu, " ").trim();

  return text.replace(/\r\n/gu, "\n").split("\n")
    .map((line) => line.replace(/[^\S\n]+/gu, " ").trim())
    .join("\n").replace(/\n{3,}/gu, "\n\n").trim();
}

export function propertyTextSchema(field: PropertyTextField) {
  return validatedTextSchema(propertyTextLimits[field], field);
}

export function validatedTextSchema(
  { min, max, letters, label }: { min: number; max: number; letters: number; label: string },
  field: PropertyTextField = "title",
) {

  return z.string().transform((input, context) => {
    const checked = field === "description" ? input.replace(/\r?\n/gu, "") : input;
    if (/[\p{Cc}\p{Cf}]/u.test(checked)) {
      context.addIssue({ code: "custom", message: `${label} contiene caracteres de control.` });
      return z.NEVER;
    }
    return normalizePropertyText(input, field);
  }).pipe(z.string()
    .min(min, `${label} debe tener al menos ${min} caracteres.`)
    .max(max, `${label} admite hasta ${max} caracteres.`)
    .superRefine((value, context) => {
      const significant = value.toLocaleLowerCase("es-BO").match(/[\p{L}\p{N}]/gu) ?? [];
      if ((significant.length > 1 && new Set(significant).size === 1) || /([^\s])\1{11}/iu.test(value)) {
        context.addIssue({ code: "custom", message: `${label} contiene una repetición excesiva de caracteres.` });
        return;
      }
      if ((value.match(/\p{L}/gu)?.length ?? 0) < letters) {
        context.addIssue({ code: "custom", message: `${label} debe incluir al menos ${letters} ${letters === 1 ? "letra" : "letras"}.` });
      }
    }));
}
