import { z } from "zod";

const canonicalPhone = /^\+[1-9]\d{7,14}$/;

export function normalizePhone(input: string): string | null {
  if (!/^[+\d .()-]+$/.test(input)) return null;
  const compact = input.replace(/[ .()-]/g, "");
  const international = /^\d{8}$/.test(compact) ? `+591${compact}`
    : compact.startsWith("00") ? `+${compact.slice(2)}` : compact;
  return canonicalPhone.test(international) && (!international.startsWith("+591") || /^\+591\d{8}$/.test(international))
    ? international : null;
}

export const commercialProfileSchema = z.strictObject({
  commercialPhone: z.string().max(40).nullable().transform((input, context) => {
    if (input === null || !input.trim()) return null;
    const phone = normalizePhone(input.trim());
    if (phone) return phone;
    context.addIssue({ code: "custom", message: "Ingresa 8 dígitos de Bolivia o un número internacional con código de país." });
    return z.NEVER;
  }),
});

export function commercialContactLinks(phone: string) {
  if (!canonicalPhone.test(phone)) return null;
  return { call: `tel:${phone}`, whatsapp: `https://wa.me/${phone.slice(1)}` };
}
