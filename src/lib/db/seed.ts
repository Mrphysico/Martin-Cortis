import { ALL_PRODUCT_SIZES, GARMENTS, type WaistSize as LegacyWaistSize } from "../../data/garments";
import type {
  ActivityLog,
  Address,
  Coupon,
  Order,
  Product,
  Settings,
  User,
  ProductSize
} from "../../types";
import { readStorage, sha256Hex, STORAGE_KEYS, writeStorage } from "./storage";

export const DEFAULT_SETTINGS: Settings = {
  storeName: "MARTIN CORTIS",
  freeShippingThreshold: 1999,
  shippingFee: 99,
  lowStockThreshold: 5,
  supportEmail: "support@martincortis.com",
  supportPhone: "+91 22 4890 1234",
  announcement: undefined
};

function daysAgoIso(days: number, hoursOffset = 0): string {
  const ms = Date.now() - days * 86_400_000 - hoursOffset * 3_600_000;
  return new Date(ms).toISOString();
}

function futureDateIso(daysFromNow: number): string {
  const ms = Date.now() + daysFromNow * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

function buildSeedProducts(): Product[] {
  const created = daysAgoIso(60);
  return GARMENTS.map((item, idx) => {
    let legacyStock: Record<LegacyWaistSize, number>;
    if (item.id === "espresso-utility-trouser") {
      legacyStock = { "28": 0, "30": 1, "32": 2, "34": 0, "36": 0 };
    } else if (item.id === "midnight-navy-lightweight") {
      legacyStock = { "28": 1, "30": 0, "32": 1, "34": 0, "36": 0 };
    } else if (item.status === "sold_out") {
      legacyStock = { "28": 0, "30": 0, "32": 0, "34": 0, "36": 0 };
    } else {
      legacyStock = {
        "28": item.sizes["28"] ? 12 : 0,
        "30": item.sizes["30"] ? 12 : 0,
        "32": item.sizes["32"] ? 12 : 0,
        "34": item.sizes["34"] ? 12 : 0,
        "36": item.sizes["36"] ? 12 : 0
      };
    }
    const stock = Object.fromEntries(
      [...ALL_PRODUCT_SIZES, "S", "M", "L", "XL"].map((size) => [
        size,
        size in legacyStock ? legacyStock[size as LegacyWaistSize] : 0
      ])
    ) as Record<ProductSize, number>;

    return {
      id: item.id,
      slug: item.id,
      title: item.title,
      category: item.category,
      color: item.color,
      price: item.price,
      specs: item.specs,
      description: item.description,
      image: item.image,
      sizes: ALL_PRODUCT_SIZES.filter((size) => size in item.sizes && item.sizes[size as LegacyWaistSize]),
      stock,
      featured: idx < 4 || item.id === "ladakh-khaki-engineered",
      published: true,
      createdAt: created,
      updatedAt: daysAgoIso(idx + 1)
    };
  });
}

async function buildSeedUsers(): Promise<User[]> {
  const [adminHash, customerHash] = await Promise.all([
    sha256Hex("Admin@123"),
    sha256Hex("Customer@123")
  ]);

  const customers: {
    id: string;
    name: string;
    email: string;
    mobile: string;
    daysAgo: number;
    address: Address;
  }[] = [
    {
      id: "cust-rohan",
      name: "Rohan Kulkarni",
      email: "rohan.kulkarni@example.com",
      mobile: "9820112233",
      daysAgo: 44,
      address: {
        id: "addr-rohan-1",
        fullName: "Rohan Kulkarni",
        mobile: "9820112233",
        line1: "402 Sea Breeze Apartments, Carter Road",
        line2: "Bandra West",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400050",
        isDefault: true
      }
    },
    {
      id: "cust-ananya",
      name: "Ananya Nair",
      email: "ananya.nair@example.com",
      mobile: "9845223344",
      daysAgo: 38,
      address: {
        id: "addr-ananya-1",
        fullName: "Ananya Nair",
        mobile: "9845223344",
        line1: "14 Indiranagar 12th Main",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560038",
        isDefault: true
      }
    },
    {
      id: "cust-kabir",
      name: "Kabir Sharma",
      email: "kabir.sharma@example.com",
      mobile: "9811334455",
      daysAgo: 29,
      address: {
        id: "addr-kabir-1",
        fullName: "Kabir Sharma",
        mobile: "9811334455",
        line1: "C-48 Defence Colony",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110024",
        isDefault: true
      }
    },
    {
      id: "cust-meera",
      name: "Meera Deshmukh",
      email: "meera.deshmukh@example.com",
      mobile: "9765445566",
      daysAgo: 19,
      address: {
        id: "addr-meera-1",
        fullName: "Meera Deshmukh",
        mobile: "9765445566",
        line1: "72 Lane 6, Koregaon Park",
        city: "Pune",
        state: "Maharashtra",
        pincode: "411001",
        isDefault: true
      }
    },
    {
      id: "cust-vikram",
      name: "Vikramaditya Rao",
      email: "vikram.rao@example.com",
      mobile: "9900556677",
      daysAgo: 12,
      address: {
        id: "addr-vikram-1",
        fullName: "Vikramaditya Rao",
        mobile: "9900556677",
        line1: "Plot 19, Jubilee Hills Road 36",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500033",
        isDefault: true
      }
    }
  ];

  const adminUser: User = {
    id: "admin-1",
    name: "Martin Cortis Admin",
    email: "admin@martincortis.com",
    mobile: "9820000001",
    passwordHash: adminHash,
    role: "admin",
    blocked: false,
    createdAt: daysAgoIso(90),
    addresses: []
  };

  return [
    adminUser,
    ...customers.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      mobile: c.mobile,
      passwordHash: customerHash,
      role: "customer" as const,
      blocked: false,
      createdAt: daysAgoIso(c.daysAgo),
      addresses: [c.address]
    }))
  ];
}

function buildSeedOrders(users: User[], products: Product[]): Order[] {
  const byId = new Map(users.map((u) => [u.id, u]));
  const pById = new Map(products.map((p) => [p.id, p]));

  const mkItem = (productId: string, size: ProductSize, qty: number) => {
    const p = pById.get(productId)!;
    return {
      productId: p.id,
      title: p.title,
      image: p.image,
      size,
      qty,
      price: p.price
    };
  };

  const specs: {
    num: number;
    userId: string;
    items: ReturnType<typeof mkItem>[];
    couponCode?: string;
    discount?: number;
    paymentMethod: Order["paymentMethod"];
    paymentStatus: Order["paymentStatus"];
    status: Order["status"];
    daysAgo: number;
    hoursOffset?: number;
    courier?: string;
    trackingNumber?: string;
    expectedDelivery?: string;
    note?: string;
  }[] = [
    {
      num: 1,
      userId: "cust-rohan",
      items: [mkItem("alpine-olive-engineered", "32", 1)],
      paymentMethod: "UPI",
      paymentStatus: "paid",
      status: "delivered",
      daysAgo: 42,
      courier: "Blue Dart",
      trackingNumber: "BD88920114",
      expectedDelivery: daysAgoIso(38).slice(0, 10)
    },
    {
      num: 2,
      userId: "cust-ananya",
      items: [mkItem("sandstone-lightweight-cargo", "30", 1)],
      paymentMethod: "CARD",
      paymentStatus: "paid",
      status: "delivered",
      daysAgo: 35,
      courier: "Delhivery",
      trackingNumber: "DL44291033",
      expectedDelivery: daysAgoIso(31).slice(0, 10)
    },
    {
      num: 3,
      userId: "cust-kabir",
      items: [
        mkItem("ladakh-khaki-engineered", "34", 1),
        mkItem("basalt-charcoal-engineered", "32", 1)
      ],
      couponCode: "RIDE500",
      discount: 500,
      paymentMethod: "UPI",
      paymentStatus: "paid",
      status: "returned",
      daysAgo: 31,
      courier: "Blue Dart",
      trackingNumber: "BD88940221",
      note: "Returned due to waist fit; size 34 exchanged."
    },
    {
      num: 4,
      userId: "cust-meera",
      items: [mkItem("limestone-everyday-trouser", "30", 1)],
      paymentMethod: "COD",
      paymentStatus: "pending",
      status: "cancelled",
      daysAgo: 26,
      note: "Customer requested cancellation prior to dispatch."
    },
    {
      num: 5,
      userId: "cust-rohan",
      items: [mkItem("ladakh-khaki-engineered", "32", 1)],
      couponCode: "WELCOME10",
      discount: 320,
      paymentMethod: "CARD",
      paymentStatus: "paid",
      status: "delivered",
      daysAgo: 21,
      courier: "Delhivery",
      trackingNumber: "DL44318890"
    },
    {
      num: 6,
      userId: "cust-vikram",
      items: [mkItem("basalt-charcoal-engineered", "34", 2)],
      couponCode: "RIDE500",
      discount: 500,
      paymentMethod: "UPI",
      paymentStatus: "paid",
      status: "delivered",
      daysAgo: 15,
      courier: "Blue Dart",
      trackingNumber: "BD88977109"
    },
    {
      num: 7,
      userId: "cust-ananya",
      items: [mkItem("midnight-navy-lightweight", "28", 1)],
      paymentMethod: "UPI",
      paymentStatus: "paid",
      status: "return_requested",
      daysAgo: 9,
      courier: "DTDC",
      trackingNumber: "DT77120455",
      note: "Prefer waist 30 exchange."
    },
    {
      num: 8,
      userId: "cust-kabir",
      items: [mkItem("espresso-utility-trouser", "32", 1)],
      paymentMethod: "COD",
      paymentStatus: "paid",
      status: "delivered",
      daysAgo: 4,
      courier: "Delhivery",
      trackingNumber: "DL44500119"
    },
    {
      num: 9,
      userId: "cust-meera",
      items: [
        mkItem("sandstone-lightweight-cargo", "32", 1),
        mkItem("limestone-everyday-trouser", "30", 1)
      ],
      couponCode: "WELCOME10",
      discount: 500,
      paymentMethod: "CARD",
      paymentStatus: "paid",
      status: "out_for_delivery",
      daysAgo: 3,
      courier: "Blue Dart",
      trackingNumber: "BD89011245",
      expectedDelivery: futureDateIso(0)
    },
    {
      num: 10,
      userId: "cust-vikram",
      items: [mkItem("alpine-olive-engineered", "34", 1)],
      paymentMethod: "UPI",
      paymentStatus: "paid",
      status: "shipped",
      daysAgo: 2,
      courier: "Delhivery",
      trackingNumber: "DL44599210",
      expectedDelivery: futureDateIso(2)
    },
    {
      num: 11,
      userId: "cust-rohan",
      items: [mkItem("basalt-charcoal-engineered", "32", 1)],
      paymentMethod: "UPI",
      paymentStatus: "paid",
      status: "packed",
      daysAgo: 2,
      hoursOffset: 3
    },
    {
      num: 12,
      userId: "cust-ananya",
      items: [mkItem("ladakh-khaki-engineered", "32", 1)],
      paymentMethod: "COD",
      paymentStatus: "pending",
      status: "placed",
      daysAgo: 1,
      hoursOffset: 10 // > 34h old -> triggers "Needs attention"
    },
    {
      num: 13,
      userId: "cust-kabir",
      items: [mkItem("sandstone-lightweight-cargo", "34", 1)],
      paymentMethod: "UPI",
      paymentStatus: "paid",
      status: "confirmed",
      daysAgo: 0,
      hoursOffset: 6
    },
    {
      num: 14,
      userId: "cust-meera",
      items: [mkItem("alpine-olive-engineered", "30", 1)],
      paymentMethod: "CARD",
      paymentStatus: "paid",
      status: "placed",
      daysAgo: 0,
      hoursOffset: 2
    }
  ];

  const flow: Order["status"][] = [
    "placed",
    "confirmed",
    "packed",
    "shipped",
    "out_for_delivery",
    "delivered"
  ];

  return specs.map((spec) => {
    const user = byId.get(spec.userId)!;
    const address = user.addresses[0];
    const subtotal = spec.items.reduce((s, i) => s + i.price * i.qty, 0);
    const discount = spec.discount || 0;
    const shipping = subtotal >= DEFAULT_SETTINGS.freeShippingThreshold ? 0 : DEFAULT_SETTINGS.shippingFee;
    const total = Math.max(0, subtotal - discount + shipping);
    const createdAt = daysAgoIso(spec.daysAgo, spec.hoursOffset || 0);

    const timeline: Order["timeline"] = [
      { status: "placed", at: createdAt, note: "Order placed", by: "customer" }
    ];

    const addStep = (status: Order["status"], hrsAfter: number, note?: string, by: "admin" | "customer" = "admin") => {
      const at = new Date(new Date(createdAt).getTime() + hrsAfter * 3_600_000).toISOString();
      timeline.push({ status, at, note, by });
    };

    if (spec.status === "cancelled") {
      addStep("cancelled", 2, spec.note, "customer");
    } else if (spec.status === "return_requested" || spec.status === "returned") {
      flow.slice(1).forEach((st, i) => addStep(st, (i + 1) * 14));
      addStep("return_requested", 96, spec.note, "customer");
      if (spec.status === "returned") {
        addStep("returned", 132, "Return received and inspected", "admin");
      }
    } else {
      const targetIdx = flow.indexOf(spec.status);
      for (let i = 1; i <= targetIdx; i++) {
        addStep(flow[i], i * 10);
      }
    }

    const updatedAt = timeline[timeline.length - 1].at;

    return {
      id: `MC-2026-${String(spec.num).padStart(5, "0")}`,
      userId: user.id,
      customerName: user.name,
      customerEmail: user.email,
      customerMobile: user.mobile,
      items: spec.items,
      subtotal,
      discount,
      shipping,
      total,
      couponCode: spec.couponCode,
      address,
      paymentMethod: spec.paymentMethod,
      paymentStatus:
        spec.status === "returned"
          ? "refunded"
          : spec.paymentStatus,
      status: spec.status,
      courier: spec.courier,
      trackingNumber: spec.trackingNumber,
      expectedDelivery: spec.expectedDelivery,
      timeline,
      createdAt,
      updatedAt
    };
  });
}

function buildSeedCoupons(): Coupon[] {
  return [
    {
      code: "WELCOME10",
      type: "percent",
      value: 10,
      minSubtotal: 1999,
      active: true,
      usedCount: 4
    },
    {
      code: "RIDE500",
      type: "flat",
      value: 500,
      minSubtotal: 3999,
      active: true,
      usedCount: 2
    }
  ];
}

function buildSeedActivity(): ActivityLog[] {
  return [
    {
      id: "act-seed-1",
      at: daysAgoIso(1, 2),
      adminId: "admin-1",
      adminName: "Martin Cortis Admin",
      action: "Updated order status to shipped",
      entity: "order",
      entityId: "MC-2026-00010",
      detail: "Delhivery • DL44599210"
    },
    {
      id: "act-seed-2",
      at: daysAgoIso(2, 4),
      adminId: "admin-1",
      adminName: "Martin Cortis Admin",
      action: "Updated inventory stock",
      entity: "product",
      entityId: "espresso-utility-trouser",
      detail: "Low stock alert noted (3 left)"
    }
  ];
}

let seedInFlight: Promise<void> | null = null;

async function runSeed(forceReset: boolean): Promise<void> {
  const alreadySeeded =
    typeof window !== "undefined" &&
    window.localStorage.getItem(STORAGE_KEYS.SEEDED) === "1";

  const existingProducts = readStorage<Product[] | null>(STORAGE_KEYS.PRODUCTS, null);
  const existingUsers = readStorage<User[] | null>(STORAGE_KEYS.USERS, null);
  const existingOrders = readStorage<Order[] | null>(STORAGE_KEYS.ORDERS, null);

  if (
    !forceReset &&
    alreadySeeded &&
    Array.isArray(existingProducts) &&
    existingProducts.length > 0 &&
    Array.isArray(existingUsers) &&
    existingUsers.length > 0 &&
    Array.isArray(existingOrders)
  ) {
    return;
  }

  const products = buildSeedProducts();
  const seededUsers = await buildSeedUsers();

  // Preserve any custom users created prior to seeding (unless force resetting demo data)
  let finalUsers = seededUsers;
  if (!forceReset && Array.isArray(existingUsers) && existingUsers.length > 0) {
    const seededEmails = new Set(seededUsers.map((u) => u.email.toLowerCase()));
    const extraUsers = existingUsers
      .filter((u) => u.email && !seededEmails.has(u.email.toLowerCase()))
      .map((u) => ({
        ...u,
        role: u.role === "admin" ? ("admin" as const) : ("customer" as const),
        blocked: Boolean(u.blocked),
        addresses: Array.isArray(u.addresses) ? u.addresses : []
      }));
    finalUsers = [...seededUsers, ...extraUsers];
  }

  const orders = buildSeedOrders(seededUsers, products);
  const coupons = buildSeedCoupons();
  const activity = buildSeedActivity();

  writeStorage(STORAGE_KEYS.PRODUCTS, products);
  writeStorage(STORAGE_KEYS.USERS, finalUsers);
  writeStorage(STORAGE_KEYS.ORDERS, orders);
  writeStorage(STORAGE_KEYS.ORDER_COUNTER, orders.length);
  writeStorage(STORAGE_KEYS.COUPONS, coupons);
  writeStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  writeStorage(STORAGE_KEYS.ACTIVITY, activity);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.SEEDED, "1");
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedInFlight) {
    seedInFlight = runSeed(false).finally(() => {
      seedInFlight = null;
    });
  }
  return seedInFlight;
}

export async function resetDemoData(): Promise<void> {
  await runSeed(true);
}
