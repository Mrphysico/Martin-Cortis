import type { Settings } from "../../types";

export const DEFAULT_SETTINGS: Settings = {
  storeName: "MARTIN CORTIS",
  freeShippingThreshold: 1999,
  shippingFee: 99,
  lowStockThreshold: 5,
  supportEmail: "support@martincortis.com",
  supportPhone: "+91 22 4890 1234",
  announcement: undefined,
  whatsappUrl: "https://wa.me/919819319689"
};

export async function ensureSeeded(): Promise<void> {
  // Backend PostgreSQL database is seeded via Prisma migrations/seed.
}

export async function resetDemoData(): Promise<void> {
  throw new Error(
    "Demo data reset is disabled while connected to the PostgreSQL backend."
  );
}
