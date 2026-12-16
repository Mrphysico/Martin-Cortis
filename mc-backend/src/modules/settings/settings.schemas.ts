import { z } from "zod";
import { isValidEmail } from "../../lib/crypto";

export const UpdateSettingsSchema = z.object({
  storeName: z.string().trim().min(1).max(120).optional(),
  freeShippingThreshold: z.number().int().min(0).optional(),
  shippingFee: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().int().min(1).optional(),
  supportEmail: z
    .string()
    .trim()
    .refine(isValidEmail, "Enter a valid support email.")
    .optional(),
  supportPhone: z.string().trim().min(1).max(40).optional(),
  announcement: z.string().trim().max(300).optional().nullable()
});
