import type { AdminActor, Coupon } from "../../types";
import { recordActivitySync } from "./activity";
import { ensureSeeded } from "./seed";
import { readStorage, simulateLatency, STORAGE_KEYS, writeStorageStrict } from "./storage";

export async function listCoupons(): Promise<Coupon[]> {
  await ensureSeeded();
  await simulateLatency(160);
  const list = readStorage<Coupon[]>(STORAGE_KEYS.COUPONS, []);
  return Array.isArray(list) ? list : [];
}

export function computeCouponDiscount(coupon: Coupon, subtotal: number): number {
  if (coupon.type === "percent") {
    return Math.min(subtotal, Math.round((subtotal * coupon.value) / 100));
  }
  return Math.min(subtotal, coupon.value);
}

export async function validateCouponCode(
  code: string,
  subtotal: number
): Promise<{ valid: true; coupon: Coupon; discount: number } | { valid: false; reason: string }> {
  await ensureSeeded();
  await simulateLatency(170);

  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, reason: "Enter a coupon code." };
  }

  const list = readStorage<Coupon[]>(STORAGE_KEYS.COUPONS, []);
  const coupon = list.find((c) => c.code.toUpperCase() === normalized);
  if (!coupon) {
    return { valid: false, reason: "Coupon code not found." };
  }
  if (!coupon.active) {
    return { valid: false, reason: "This coupon is currently inactive." };
  }
  if (coupon.expiresAt) {
    const expTime = new Date(coupon.expiresAt).getTime();
    if (Number.isFinite(expTime) && expTime < Date.now()) {
      return { valid: false, reason: "This coupon has expired." };
    }
  }
  if (subtotal < coupon.minSubtotal) {
    return {
      valid: false,
      reason: `Minimum order subtotal of ₹${coupon.minSubtotal.toLocaleString("en-IN")} required.`
    };
  }

  return {
    valid: true,
    coupon,
    discount: computeCouponDiscount(coupon, subtotal)
  };
}

export async function upsertCoupon(
  input: Omit<Coupon, "usedCount"> & { usedCount?: number },
  originalCode: string | null,
  actor: AdminActor
): Promise<Coupon> {
  await ensureSeeded();
  await simulateLatency(190);

  const normalizedCode = input.code.trim().toUpperCase();
  if (!normalizedCode) {
    throw new Error("Coupon code is required.");
  }

  const list = readStorage<Coupon[]>(STORAGE_KEYS.COUPONS, []);
  const existingConflict = list.find(
    (c) =>
      c.code.toUpperCase() === normalizedCode &&
      (!originalCode || c.code.toUpperCase() !== originalCode.toUpperCase())
  );
  if (existingConflict) {
    throw new Error(`Coupon "${normalizedCode}" already exists.`);
  }

  let saved: Coupon;
  let nextList: Coupon[];
  if (originalCode) {
    const prev = list.find((c) => c.code.toUpperCase() === originalCode.toUpperCase());
    saved = {
      code: normalizedCode,
      type: input.type,
      value: Math.max(1, Math.round(input.value)),
      minSubtotal: Math.max(0, Math.round(input.minSubtotal)),
      active: input.active,
      expiresAt: input.expiresAt?.trim() || undefined,
      usedCount: prev ? prev.usedCount : input.usedCount ?? 0
    };
    nextList = list.map((c) =>
      c.code.toUpperCase() === originalCode.toUpperCase() ? saved : c
    );
    recordActivitySync(
      actor,
      "Updated coupon",
      "coupon",
      saved.code,
      `${saved.type === "percent" ? `${saved.value}%` : `₹${saved.value}`} off`
    );
  } else {
    saved = {
      code: normalizedCode,
      type: input.type,
      value: Math.max(1, Math.round(input.value)),
      minSubtotal: Math.max(0, Math.round(input.minSubtotal)),
      active: input.active,
      expiresAt: input.expiresAt?.trim() || undefined,
      usedCount: 0
    };
    nextList = [saved, ...list];
    recordActivitySync(
      actor,
      "Created coupon",
      "coupon",
      saved.code,
      `${saved.type === "percent" ? `${saved.value}%` : `₹${saved.value}`} off`
    );
  }

  writeStorageStrict(STORAGE_KEYS.COUPONS, nextList);
  return saved;
}

export async function toggleCouponActive(
  code: string,
  actor: AdminActor
): Promise<Coupon> {
  await ensureSeeded();
  await simulateLatency(160);

  const list = readStorage<Coupon[]>(STORAGE_KEYS.COUPONS, []);
  const target = list.find((c) => c.code === code);
  if (!target) throw new Error("Coupon not found.");

  const updated: Coupon = { ...target, active: !target.active };
  writeStorageStrict(
    STORAGE_KEYS.COUPONS,
    list.map((c) => (c.code === code ? updated : c))
  );
  recordActivitySync(
    actor,
    updated.active ? "Activated coupon" : "Deactivated coupon",
    "coupon",
    code
  );
  return updated;
}

export async function deleteCoupon(code: string, actor: AdminActor): Promise<void> {
  await ensureSeeded();
  await simulateLatency(160);

  const list = readStorage<Coupon[]>(STORAGE_KEYS.COUPONS, []);
  writeStorageStrict(
    STORAGE_KEYS.COUPONS,
    list.filter((c) => c.code !== code)
  );
  recordActivitySync(actor, "Deleted coupon", "coupon", code);
}

export function incrementCouponUsageSync(code: string): void {
  const normalized = code.trim().toUpperCase();
  const list = readStorage<Coupon[]>(STORAGE_KEYS.COUPONS, []);
  const next = list.map((c) =>
    c.code.toUpperCase() === normalized ? { ...c, usedCount: c.usedCount + 1 } : c
  );
  writeStorageStrict(STORAGE_KEYS.COUPONS, next);
}
