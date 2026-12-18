import { z } from "zod";

export const CreateSaleEventSchema = z
  .object({
    title: z.string().trim().min(2).max(80),
    posterUrl: z.string().trim().max(2000).optional().nullable(),
    videoUrl: z.string().trim().max(2000).optional().nullable(),
    discountPercent: z.coerce.number().int().min(1).max(90),
    productIds: z.array(z.string().min(1)).min(1),
    startAt: z.coerce.date(),
    endAt: z.coerce.date()
  })
  .refine((value) => Boolean(value.posterUrl || value.videoUrl), {
    message: "Add an event poster or video.",
    path: ["posterUrl"]
  })
  .refine((value) => value.endAt.getTime() > value.startAt.getTime(), {
    message: "End time must be after start time.",
    path: ["endAt"]
  });

export type CreateSaleEventInput = z.infer<typeof CreateSaleEventSchema>;
