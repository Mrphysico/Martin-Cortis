import type {
  Address,
  AdminActor,
  Order,
  OrderItem,
  OrderStatus
} from "../../types";
import { recordActivitySync } from "./activity";
import { incrementCouponUsageSync, validateCouponCode } from "./coupons";
import {
  deductStockForItemsSync,
  restoreStockForItemsSync,
  validateStockForItemsSync
} from "./products";
import { ensureSeeded } from "./seed";
import { getSettingsSync } from "./settings";
import { readStorage, simulateLatency, STORAGE_KEYS, writeStorageStrict } from "./storage";
import { normalizeMobileDigits, saveAddressForUser } from "./users";

const TRANSITION_MAP: Record<OrderStatus, OrderStatus[]> = {
  placed: ["confirmed", "packed", "cancelled"],
  confirmed: ["packed", "shipped", "cancelled"],
  packed: ["shipped", "out_for_delivery", "cancelled"],
  shipped: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
  delivered: ["return_requested", "returned"],
  return_requested: ["returned", "delivered"],
  cancelled: [],
  returned: []
};

export function getAllowedNextStatuses(current: OrderStatus): OrderStatus[] {
  return TRANSITION_MAP[current] || [];
}

export function readOrdersSync(): Order[] {
  const raw = readStorage<Order[]>(STORAGE_KEYS.ORDERS, []);
  return Array.isArray(raw) ? raw : [];
}

function nextOrderIdSync(): string {
  const current = readStorage<number>(STORAGE_KEYS.ORDER_COUNTER, 0);
  const next = (Number.isFinite(current) ? current : 0) + 1;
  writeStorageStrict(STORAGE_KEYS.ORDER_COUNTER, next);
  const year = new Date().getFullYear();
  return `MC-${year}-${String(next).padStart(5, "0")}`;
}

export async function listOrders(): Promise<Order[]> {
  await ensureSeeded();
  await simulateLatency(170);
  return readOrdersSync().sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function listOrdersByUserId(userId: string): Promise<Order[]> {
  await ensureSeeded();
  await simulateLatency(160);
  return readOrdersSync()
    .filter((o) => o.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  await ensureSeeded();
  await simulateLatency(150);
  return (
    readOrdersSync().find(
      (o) => o.id.toUpperCase() === orderId.trim().toUpperCase()
    ) || null
  );
}

export async function findOrderForGuestTrack(
  orderId: string,
  contact: string
): Promise<Omit<Order, "adminNotes"> | null> {
  await ensureSeeded();
  await simulateLatency(180);

  const normalizedId = orderId.trim().toUpperCase();
  const trimmedContact = contact.trim();
  const contactLower = trimmedContact.toLowerCase();
  const contactMobile = normalizeMobileDigits(trimmedContact);

  const matched = readOrdersSync().find((o) => {
    if (o.id.toUpperCase() !== normalizedId) return false;
    const emailMatch = o.customerEmail.toLowerCase() === contactLower;
    const mobileMatch =
      contactMobile !== null && o.customerMobile === contactMobile;
    return emailMatch || mobileMatch;
  });

  if (!matched) return null;
  const { adminNotes: _ignored, ...publicOrder } = matched;
  void _ignored;
  return publicOrder;
}

export interface CreateOrderInput {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerMobile: string;
  items: OrderItem[];
  address: Address;
  paymentMethod: Order["paymentMethod"];
  couponCode?: string;
  saveAddress?: boolean;
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  await ensureSeeded();
  await simulateLatency(240);

  if (input.items.length === 0) {
    throw new Error("Your bag is empty.");
  }

  // Re-check stock atomically right before creating the order
  validateStockForItemsSync(input.items);

  const subtotal = input.items.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  let discount = 0;
  let appliedCode: string | undefined;
  if (input.couponCode && input.couponCode.trim()) {
    const check = await validateCouponCode(input.couponCode, subtotal);
    if (!check.valid) {
      throw new Error(check.reason);
    }
    discount = check.discount;
    appliedCode = check.coupon.code;
  }

  const settings = getSettingsSync();
  const shipping =
    subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const total = Math.max(0, subtotal - discount + shipping);

  const now = new Date().toISOString();
  const orderId = nextOrderIdSync();

  const order: Order = {
    id: orderId,
    userId: input.userId,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerMobile: input.customerMobile,
    items: input.items.map((item) => ({ ...item })),
    subtotal,
    discount,
    shipping,
    total,
    couponCode: appliedCode,
    address: { ...input.address },
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentMethod === "COD" ? "pending" : "paid",
    status: "placed",
    timeline: [
      {
        status: "placed",
        at: now,
        note: "Order placed",
        by: "customer"
      }
    ],
    createdAt: now,
    updatedAt: now
  };

  deductStockForItemsSync(input.items);
  if (appliedCode) {
    incrementCouponUsageSync(appliedCode);
  }
  if (input.saveAddress !== false) {
    await saveAddressForUser(input.userId, input.address);
  }

  const orders = readOrdersSync();
  writeStorageStrict(STORAGE_KEYS.ORDERS, [order, ...orders]);
  return order;
}

export async function cancelOrderByCustomer(
  orderId: string,
  userId: string,
  reason?: string
): Promise<Order> {
  await ensureSeeded();
  await simulateLatency(200);

  const orders = readOrdersSync();
  const target = orders.find((o) => o.id === orderId);
  if (!target || target.userId !== userId) {
    throw new Error("Order not found.");
  }

  if (target.status !== "placed" && target.status !== "confirmed") {
    throw new Error("This order can no longer be cancelled.");
  }

  restoreStockForItemsSync(target.items);
  const now = new Date().toISOString();

  const updated: Order = {
    ...target,
    status: "cancelled",
    paymentStatus:
      target.paymentStatus === "paid" ? "refunded" : target.paymentStatus,
    timeline: [
      ...target.timeline,
      {
        status: "cancelled",
        at: now,
        note: reason?.trim() || "Cancelled by customer",
        by: "customer"
      }
    ],
    updatedAt: now
  };

  writeStorageStrict(
    STORAGE_KEYS.ORDERS,
    orders.map((o) => (o.id === orderId ? updated : o))
  );
  return updated;
}

export async function requestReturnByCustomer(
  orderId: string,
  userId: string,
  reason: string
): Promise<Order> {
  await ensureSeeded();
  await simulateLatency(200);

  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    throw new Error("Please provide a reason for your return request.");
  }

  const orders = readOrdersSync();
  const target = orders.find((o) => o.id === orderId);
  if (!target || target.userId !== userId) {
    throw new Error("Order not found.");
  }
  if (target.status !== "delivered") {
    throw new Error("Only delivered orders can be returned.");
  }

  const deliveredEntry = [...target.timeline]
    .reverse()
    .find((t) => t.status === "delivered");
  const deliveredAt = new Date(
    deliveredEntry?.at || target.updatedAt
  ).getTime();
  const daysSinceDelivery = (Date.now() - deliveredAt) / (1000 * 60 * 60 * 24);
  if (daysSinceDelivery > 7) {
    throw new Error("The 7-day return window has passed for this order.");
  }

  const now = new Date().toISOString();
  const updated: Order = {
    ...target,
    status: "return_requested",
    timeline: [
      ...target.timeline,
      {
        status: "return_requested",
        at: now,
        note: trimmedReason,
        by: "customer"
      }
    ],
    updatedAt: now
  };

  writeStorageStrict(
    STORAGE_KEYS.ORDERS,
    orders.map((o) => (o.id === orderId ? updated : o))
  );
  return updated;
}

export async function updateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  opts: {
    note?: string;
    courier?: string;
    trackingNumber?: string;
    expectedDelivery?: string;
    refundPayment?: boolean;
  },
  actor: AdminActor
): Promise<Order> {
  await ensureSeeded();
  await simulateLatency(200);

  const orders = readOrdersSync();
  const target = orders.find((o) => o.id === orderId);
  if (!target) throw new Error("Order not found.");

  const allowed = getAllowedNextStatuses(target.status);
  if (!allowed.includes(nextStatus)) {
    throw new Error(
      `Cannot transition order from "${target.status}" to "${nextStatus}".`
    );
  }

  const courier = (opts.courier ?? target.courier ?? "").trim();
  const trackingNumber = (
    opts.trackingNumber ??
    target.trackingNumber ??
    ""
  ).trim();
  const expectedDelivery = (
    opts.expectedDelivery ??
    target.expectedDelivery ??
    ""
  ).trim();

  if (nextStatus === "shipped" && (!courier || !trackingNumber)) {
    throw new Error(
      "Courier and tracking number are required when marking an order as Shipped."
    );
  }

  if (nextStatus === "cancelled") {
    restoreStockForItemsSync(target.items);
  }

  const now = new Date().toISOString();
  let nextPaymentStatus = target.paymentStatus;
  if (
    (nextStatus === "cancelled" || nextStatus === "returned") &&
    opts.refundPayment &&
    target.paymentStatus === "paid"
  ) {
    nextPaymentStatus = "refunded";
  }

  const updated: Order = {
    ...target,
    status: nextStatus,
    courier: courier || undefined,
    trackingNumber: trackingNumber || undefined,
    expectedDelivery: expectedDelivery || undefined,
    paymentStatus: nextPaymentStatus,
    timeline: [
      ...target.timeline,
      {
        status: nextStatus,
        at: now,
        note: opts.note?.trim() || undefined,
        by: "admin"
      }
    ],
    updatedAt: now
  };

  writeStorageStrict(
    STORAGE_KEYS.ORDERS,
    orders.map((o) => (o.id === orderId ? updated : o))
  );
  recordActivitySync(
    actor,
    `Updated order status to ${nextStatus}`,
    "order",
    orderId,
    opts.note?.trim() || undefined
  );
  return updated;
}

export async function bulkUpdateOrderStatus(
  orderIds: string[],
  nextStatus: OrderStatus,
  actor: AdminActor
): Promise<{ updatedCount: number; skippedCount: number }> {
  await ensureSeeded();
  await simulateLatency(220);

  const idSet = new Set(orderIds);
  const orders = readOrdersSync();
  const now = new Date().toISOString();
  let updatedCount = 0;
  let skippedCount = 0;

  const next = orders.map((order) => {
    if (!idSet.has(order.id)) return order;
    const allowed = getAllowedNextStatuses(order.status);
    if (!allowed.includes(nextStatus)) {
      skippedCount++;
      return order;
    }
    if (nextStatus === "shipped" && (!order.courier || !order.trackingNumber)) {
      skippedCount++;
      return order;
    }
    if (nextStatus === "cancelled") {
      restoreStockForItemsSync(order.items);
    }
    updatedCount++;
    return {
      ...order,
      status: nextStatus,
      timeline: [
        ...order.timeline,
        {
          status: nextStatus,
          at: now,
          note: "Bulk status update",
          by: "admin" as const
        }
      ],
      updatedAt: now
    };
  });

  writeStorageStrict(STORAGE_KEYS.ORDERS, next);
  recordActivitySync(
    actor,
    `Bulk updated ${updatedCount} order(s) to ${nextStatus}`,
    "order",
    undefined,
    skippedCount > 0 ? `${skippedCount} skipped` : undefined
  );
  return { updatedCount, skippedCount };
}

export async function updateOrderShippingDetails(
  orderId: string,
  shipping: {
    courier?: string;
    trackingNumber?: string;
    expectedDelivery?: string;
  },
  actor: AdminActor
): Promise<Order> {
  await ensureSeeded();
  await simulateLatency(170);

  const orders = readOrdersSync();
  const target = orders.find((o) => o.id === orderId);
  if (!target) throw new Error("Order not found.");

  const updated: Order = {
    ...target,
    courier: shipping.courier?.trim() || undefined,
    trackingNumber: shipping.trackingNumber?.trim() || undefined,
    expectedDelivery: shipping.expectedDelivery?.trim() || undefined,
    updatedAt: new Date().toISOString()
  };

  writeStorageStrict(
    STORAGE_KEYS.ORDERS,
    orders.map((o) => (o.id === orderId ? updated : o))
  );
  recordActivitySync(
    actor,
    "Updated order shipping details",
    "order",
    orderId,
    updated.trackingNumber
      ? `${updated.courier || "Courier"} • ${updated.trackingNumber}`
      : undefined
  );
  return updated;
}

export async function updateOrderPaymentStatus(
  orderId: string,
  paymentStatus: Order["paymentStatus"],
  actor: AdminActor
): Promise<Order> {
  await ensureSeeded();
  await simulateLatency(160);

  const orders = readOrdersSync();
  const target = orders.find((o) => o.id === orderId);
  if (!target) throw new Error("Order not found.");

  const updated: Order = {
    ...target,
    paymentStatus,
    updatedAt: new Date().toISOString()
  };

  writeStorageStrict(
    STORAGE_KEYS.ORDERS,
    orders.map((o) => (o.id === orderId ? updated : o))
  );
  recordActivitySync(
    actor,
    `Marked payment as ${paymentStatus}`,
    "order",
    orderId
  );
  return updated;
}

export async function updateOrderAdminNotes(
  orderId: string,
  adminNotes: string,
  actor: AdminActor
): Promise<Order> {
  await ensureSeeded();
  await simulateLatency(150);

  const orders = readOrdersSync();
  const target = orders.find((o) => o.id === orderId);
  if (!target) throw new Error("Order not found.");

  const updated: Order = {
    ...target,
    adminNotes: adminNotes.trim() || undefined,
    updatedAt: new Date().toISOString()
  };

  writeStorageStrict(
    STORAGE_KEYS.ORDERS,
    orders.map((o) => (o.id === orderId ? updated : o))
  );
  recordActivitySync(actor, "Updated internal order notes", "order", orderId);
  return updated;
}
