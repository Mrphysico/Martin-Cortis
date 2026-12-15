import type {
  AdminActor,
  OrderItem,
  Product,
  StockStatus,
  WaistSize
} from "../../types";
import { recordActivitySync } from "./activity";
import { ensureSeeded } from "./seed";
import { readStorage, simulateLatency, STORAGE_KEYS, writeStorageStrict } from "./storage";

export const WAIST_SIZES: WaistSize[] = ["28", "30", "32", "34", "36"];

export function getTotalStock(product: Product): number {
  return WAIST_SIZES.reduce((sum, sz) => sum + (product.stock[sz] || 0), 0);
}

export function getProductStatus(
  product: Product,
  lowStockThreshold = 5
): StockStatus {
  const total = getTotalStock(product);
  if (total <= 0) return "sold_out";
  if (total <= lowStockThreshold) return "low_stock";
  return "in_stock";
}

export function getProductStockLabel(
  product: Product,
  lowStockThreshold = 5
): string {
  const total = getTotalStock(product);
  const status = getProductStatus(product, lowStockThreshold);
  if (status === "sold_out") return "SOLD OUT";
  if (status === "low_stock") return `LOW STOCK (${total} LEFT)`;
  return "IN STOCK";
}

export function getProductSizesAvailability(
  product: Product
): Record<WaistSize, boolean> {
  return {
    "28": (product.stock["28"] || 0) > 0,
    "30": (product.stock["30"] || 0) > 0,
    "32": (product.stock["32"] || 0) > 0,
    "34": (product.stock["34"] || 0) > 0,
    "36": (product.stock["36"] || 0) > 0
  };
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function readProductsSync(): Product[] {
  const raw = readStorage<Product[]>(STORAGE_KEYS.PRODUCTS, []);
  return Array.isArray(raw) ? raw : [];
}

export async function listProducts(): Promise<Product[]> {
  await ensureSeeded();
  await simulateLatency(160);
  return readProductsSync();
}

export async function listPublishedProducts(): Promise<Product[]> {
  await ensureSeeded();
  await simulateLatency(150);
  return readProductsSync().filter((p) => p.published);
}

export async function getProductById(id: string): Promise<Product | null> {
  await ensureSeeded();
  await simulateLatency(150);
  return readProductsSync().find((p) => p.id === id) || null;
}

export interface ProductInput {
  title: string;
  slug: string;
  category: Product["category"];
  color: string;
  price: number;
  compareAtPrice?: number;
  specs: string;
  description: string;
  image: string;
  gallery?: string[];
  stock: Record<WaistSize, number>;
  featured: boolean;
  published: boolean;
}

function validateProductInput(
  input: ProductInput,
  existing: Product[],
  ignoreId?: string
): void {
  const titleTrim = input.title.trim();
  if (!titleTrim) throw new Error("Product title is required.");

  const duplicateTitle = existing.some(
    (p) =>
      p.id !== ignoreId &&
      p.title.trim().toLowerCase() === titleTrim.toLowerCase()
  );
  if (duplicateTitle) {
    throw new Error(`A product titled "${titleTrim}" already exists.`);
  }

  const slugTrim = (input.slug || slugifyTitle(titleTrim)).trim();
  if (!slugTrim) throw new Error("Product slug is required.");

  const duplicateSlug = existing.some(
    (p) => p.id !== ignoreId && p.slug.toLowerCase() === slugTrim.toLowerCase()
  );
  if (duplicateSlug) {
    throw new Error(`Slug "${slugTrim}" is already in use.`);
  }

  if (!Number.isFinite(input.price) || input.price <= 0) {
    throw new Error("Price must be greater than ₹0.");
  }

  if (!input.image.trim()) {
    throw new Error("Primary product image is required.");
  }

  for (const sz of WAIST_SIZES) {
    const qty = input.stock[sz];
    if (!Number.isInteger(qty) || qty < 0) {
      throw new Error(`Stock for waist ${sz}" must be a whole number >= 0.`);
    }
  }
}

export async function createProduct(
  input: ProductInput,
  actor: AdminActor
): Promise<Product> {
  await ensureSeeded();
  await simulateLatency(200);

  const existing = readProductsSync();
  validateProductInput(input, existing);

  const now = new Date().toISOString();
  const baseSlug = slugifyTitle(input.slug || input.title);
  let id = baseSlug || `product-${Date.now()}`;
  if (existing.some((p) => p.id === id)) {
    id = `${id}-${Date.now().toString(36).slice(-4)}`;
  }

  const created: Product = {
    id,
    slug: baseSlug || id,
    title: input.title.trim(),
    category: input.category,
    color: input.color.trim(),
    price: Math.round(input.price),
    compareAtPrice:
      input.compareAtPrice && input.compareAtPrice > 0
        ? Math.round(input.compareAtPrice)
        : undefined,
    specs: input.specs.trim(),
    description: input.description.trim(),
    image: input.image.trim(),
    gallery: input.gallery?.map((u) => u.trim()).filter(Boolean),
    stock: { ...input.stock },
    featured: input.featured,
    published: input.published,
    createdAt: now,
    updatedAt: now
  };

  writeStorageStrict(STORAGE_KEYS.PRODUCTS, [created, ...existing]);
  recordActivitySync(
    actor,
    "Created product",
    "product",
    created.id,
    `${created.title} (${getTotalStock(created)} units)`
  );
  return created;
}

export async function updateProduct(
  id: string,
  patch: Partial<ProductInput>,
  actor: AdminActor
): Promise<Product> {
  await ensureSeeded();
  await simulateLatency(190);

  const existing = readProductsSync();
  const current = existing.find((p) => p.id === id);
  if (!current) throw new Error("Product not found.");

  const merged: ProductInput = {
    title: patch.title ?? current.title,
    slug: patch.slug ?? current.slug,
    category: patch.category ?? current.category,
    color: patch.color ?? current.color,
    price: patch.price ?? current.price,
    compareAtPrice:
      patch.compareAtPrice !== undefined
        ? patch.compareAtPrice
        : current.compareAtPrice,
    specs: patch.specs ?? current.specs,
    description: patch.description ?? current.description,
    image: patch.image ?? current.image,
    gallery: patch.gallery !== undefined ? patch.gallery : current.gallery,
    stock: patch.stock ?? current.stock,
    featured: patch.featured ?? current.featured,
    published: patch.published ?? current.published
  };

  validateProductInput(merged, existing, id);

  const updated: Product = {
    ...current,
    ...merged,
    title: merged.title.trim(),
    slug: slugifyTitle(merged.slug || merged.title),
    color: merged.color.trim(),
    price: Math.round(merged.price),
    compareAtPrice:
      merged.compareAtPrice && merged.compareAtPrice > 0
        ? Math.round(merged.compareAtPrice)
        : undefined,
    specs: merged.specs.trim(),
    description: merged.description.trim(),
    image: merged.image.trim(),
    gallery: merged.gallery?.map((u) => u.trim()).filter(Boolean),
    stock: { ...merged.stock },
    updatedAt: new Date().toISOString()
  };

  writeStorageStrict(
    STORAGE_KEYS.PRODUCTS,
    existing.map((p) => (p.id === id ? updated : p))
  );
  recordActivitySync(actor, "Updated product", "product", id, updated.title);
  return updated;
}

export async function duplicateProduct(
  id: string,
  actor: AdminActor
): Promise<Product> {
  await ensureSeeded();
  await simulateLatency(180);

  const existing = readProductsSync();
  const source = existing.find((p) => p.id === id);
  if (!source) throw new Error("Product not found.");

  const suffix = Date.now().toString(36).slice(-4);
  const copyTitle = `${source.title} (Copy ${suffix.toUpperCase()})`;
  const copySlug = `${source.slug}-copy-${suffix}`;
  const now = new Date().toISOString();

  const copy: Product = {
    ...source,
    id: `${source.id}-copy-${suffix}`,
    slug: copySlug,
    title: copyTitle,
    stock: { ...source.stock },
    published: false,
    featured: false,
    createdAt: now,
    updatedAt: now
  };

  writeStorageStrict(STORAGE_KEYS.PRODUCTS, [copy, ...existing]);
  recordActivitySync(actor, "Duplicated product", "product", copy.id, copy.title);
  return copy;
}

export async function deleteProduct(id: string, actor: AdminActor): Promise<void> {
  await ensureSeeded();
  await simulateLatency(180);

  const existing = readProductsSync();
  const target = existing.find((p) => p.id === id);
  if (!target) return;

  writeStorageStrict(
    STORAGE_KEYS.PRODUCTS,
    existing.filter((p) => p.id !== id)
  );
  recordActivitySync(actor, "Deleted product", "product", id, target.title);
}

export async function bulkUpdateProducts(
  ids: string[],
  patch: { published?: boolean },
  actor: AdminActor
): Promise<Product[]> {
  await ensureSeeded();
  await simulateLatency(200);

  const idSet = new Set(ids);
  const existing = readProductsSync();
  const now = new Date().toISOString();

  const next = existing.map((p) =>
    idSet.has(p.id)
      ? {
          ...p,
          published: patch.published !== undefined ? patch.published : p.published,
          updatedAt: now
        }
      : p
  );

  writeStorageStrict(STORAGE_KEYS.PRODUCTS, next);
  recordActivitySync(
    actor,
    patch.published ? "Bulk published products" : "Bulk unpublished products",
    "product",
    undefined,
    `${ids.length} product(s)`
  );
  return next;
}

export async function bulkDeleteProducts(
  ids: string[],
  actor: AdminActor
): Promise<void> {
  await ensureSeeded();
  await simulateLatency(200);

  const idSet = new Set(ids);
  const existing = readProductsSync();
  writeStorageStrict(
    STORAGE_KEYS.PRODUCTS,
    existing.filter((p) => !idSet.has(p.id))
  );
  recordActivitySync(
    actor,
    "Bulk deleted products",
    "product",
    undefined,
    `${ids.length} product(s)`
  );
}

export async function updateStockBulk(
  updates: { productId: string; stock: Record<WaistSize, number> }[],
  actor: AdminActor
): Promise<Product[]> {
  await ensureSeeded();
  await simulateLatency(200);

  const map = new Map(updates.map((u) => [u.productId, u.stock]));
  const existing = readProductsSync();
  const now = new Date().toISOString();

  const next = existing.map((p) => {
    const nextStock = map.get(p.id);
    if (!nextStock) return p;
    return {
      ...p,
      stock: {
        "28": Math.max(0, Math.round(nextStock["28"])),
        "30": Math.max(0, Math.round(nextStock["30"])),
        "32": Math.max(0, Math.round(nextStock["32"])),
        "34": Math.max(0, Math.round(nextStock["34"])),
        "36": Math.max(0, Math.round(nextStock["36"]))
      },
      updatedAt: now
    };
  });

  writeStorageStrict(STORAGE_KEYS.PRODUCTS, next);
  recordActivitySync(
    actor,
    "Updated inventory stock",
    "product",
    undefined,
    `${updates.length} product(s) adjusted`
  );
  return next;
}

export function validateStockForItemsSync(items: OrderItem[]): void {
  const products = readProductsSync();
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || !product.published) {
      throw new Error(`"${item.title}" is no longer available.`);
    }
    const sz = item.size as WaistSize;
    const available = product.stock[sz] ?? 0;
    if (available < item.qty) {
      throw new Error(
        available === 0
          ? `"${product.title}" (Waist ${sz}") is sold out.`
          : `Only ${available} left for "${product.title}" (Waist ${sz}").`
      );
    }
  }
}

export function deductStockForItemsSync(items: OrderItem[]): void {
  const products = readProductsSync();
  const now = new Date().toISOString();
  const next = products.map((product) => {
    const matching = items.filter((i) => i.productId === product.id);
    if (matching.length === 0) return product;
    const nextStock = { ...product.stock };
    for (const item of matching) {
      const sz = item.size as WaistSize;
      nextStock[sz] = Math.max(0, (nextStock[sz] || 0) - item.qty);
    }
    return { ...product, stock: nextStock, updatedAt: now };
  });
  writeStorageStrict(STORAGE_KEYS.PRODUCTS, next);
}

export function restoreStockForItemsSync(items: OrderItem[]): void {
  const products = readProductsSync();
  const now = new Date().toISOString();
  const next = products.map((product) => {
    const matching = items.filter((i) => i.productId === product.id);
    if (matching.length === 0) return product;
    const nextStock = { ...product.stock };
    for (const item of matching) {
      const sz = item.size as WaistSize;
      nextStock[sz] = (nextStock[sz] || 0) + item.qty;
    }
    return { ...product, stock: nextStock, updatedAt: now };
  });
  writeStorageStrict(STORAGE_KEYS.PRODUCTS, next);
}
