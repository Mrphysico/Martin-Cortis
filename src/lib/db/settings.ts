import type { AdminActor, Settings } from "../../types";
import { recordActivitySync } from "./activity";
import { DEFAULT_SETTINGS, ensureSeeded } from "./seed";
import { readStorage, simulateLatency, STORAGE_KEYS, writeStorageStrict } from "./storage";

export async function getSettings(): Promise<Settings> {
  await ensureSeeded();
  await simulateLatency(150);
  const stored = readStorage<Settings | null>(STORAGE_KEYS.SETTINGS, null);
  if (!stored || typeof stored.freeShippingThreshold !== "number") {
    return { ...DEFAULT_SETTINGS };
  }
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function getSettingsSync(): Settings {
  const stored = readStorage<Settings | null>(STORAGE_KEYS.SETTINGS, null);
  if (!stored || typeof stored.freeShippingThreshold !== "number") {
    return { ...DEFAULT_SETTINGS };
  }
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function updateSettings(
  patch: Partial<Settings>,
  actor: AdminActor
): Promise<Settings> {
  await ensureSeeded();
  await simulateLatency(180);

  const current = getSettingsSync();
  const next: Settings = {
    ...current,
    ...patch,
    storeName: (patch.storeName ?? current.storeName).trim() || "MARTIN CORTIS",
    freeShippingThreshold: Math.max(
      0,
      Math.round(Number(patch.freeShippingThreshold ?? current.freeShippingThreshold))
    ),
    shippingFee: Math.max(0, Math.round(Number(patch.shippingFee ?? current.shippingFee))),
    lowStockThreshold: Math.max(
      1,
      Math.round(Number(patch.lowStockThreshold ?? current.lowStockThreshold))
    ),
    supportEmail: (patch.supportEmail ?? current.supportEmail).trim(),
    supportPhone: (patch.supportPhone ?? current.supportPhone).trim(),
    announcement:
      patch.announcement !== undefined
        ? patch.announcement.trim() || undefined
        : current.announcement
  };

  writeStorageStrict(STORAGE_KEYS.SETTINGS, next);
  recordActivitySync(
    actor,
    "Updated store settings",
    "settings",
    "store-settings",
    `Free shipping >= ₹${next.freeShippingThreshold}, fee ₹${next.shippingFee}`
  );
  return next;
}
