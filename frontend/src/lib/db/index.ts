/**
 * FRONT-END DEMO DATA LAYER (localStorage-backed repositories)
 * -----------------------------------------------------------------------------
 * IMPORTANT: This module runs strictly in the browser using localStorage and
 * simulated async latency. Client-side role/auth/stock checks are NOT security
 * and MUST be replaced with a real authenticated backend API and database
 * before deploying to production.
 * -----------------------------------------------------------------------------
 */

import type { StoreDatabaseSnapshot } from "../../types";
import { listActivity } from "./activity";
import { listCoupons } from "./coupons";
import { listOrders } from "./orders";
import { listProducts } from "./products";
import { ensureSeeded, resetDemoData } from "./seed";
import { getSettings } from "./settings";
import { STORAGE_KEYS, writeStorageStrict } from "./storage";
import { listUsers } from "./users";

export * from "./storage";
export * from "./seed";
export * from "./products";
export * from "./users";
export * from "./orders";
export * from "./coupons";
export * from "./settings";
export * from "./activity";

export async function exportAllData(): Promise<StoreDatabaseSnapshot> {
  await ensureSeeded();
  const [products, users, orders, coupons, settings, activity] =
    await Promise.all([
      listProducts(),
      listUsers(),
      listOrders(),
      listCoupons(),
      getSettings(),
      listActivity()
    ]);

  let orderCounter = orders.length;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.ORDER_COUNTER);
    if (raw) {
      const parsed = JSON.parse(raw) as number;
      if (Number.isFinite(parsed)) orderCounter = parsed;
    }
  } catch {
    // ignore
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    products,
    users,
    orders,
    orderCounter,
    coupons,
    settings,
    activity
  };
}

export async function importAllData(rawJsonText: string): Promise<void> {
  let parsed: Partial<StoreDatabaseSnapshot>;
  try {
    parsed = JSON.parse(rawJsonText) as Partial<StoreDatabaseSnapshot>;
  } catch {
    throw new Error("Invalid JSON file.");
  }

  if (
    !parsed ||
    !Array.isArray(parsed.products) ||
    !Array.isArray(parsed.users) ||
    !Array.isArray(parsed.orders) ||
    !Array.isArray(parsed.coupons) ||
    !parsed.settings
  ) {
    throw new Error(
      "Invalid export format: missing required store collections."
    );
  }

  const hasAdmin = parsed.users.some(
    (u) => u && u.role === "admin" && !u.blocked
  );
  if (!hasAdmin) {
    throw new Error("Import rejected: dataset must contain at least one active admin.");
  }

  writeStorageStrict(STORAGE_KEYS.PRODUCTS, parsed.products);
  writeStorageStrict(STORAGE_KEYS.USERS, parsed.users);
  writeStorageStrict(STORAGE_KEYS.ORDERS, parsed.orders);
  writeStorageStrict(
    STORAGE_KEYS.ORDER_COUNTER,
    typeof parsed.orderCounter === "number"
      ? parsed.orderCounter
      : parsed.orders.length
  );
  writeStorageStrict(STORAGE_KEYS.COUPONS, parsed.coupons);
  writeStorageStrict(STORAGE_KEYS.SETTINGS, parsed.settings);
  writeStorageStrict(
    STORAGE_KEYS.ACTIVITY,
    Array.isArray(parsed.activity) ? parsed.activity : []
  );
  window.localStorage.setItem(STORAGE_KEYS.SEEDED, "1");
}

export { resetDemoData };
