import type {
  AdminActor,
  Product,
  ProductSize,
  StockStatus
} from "../../types";
import { ALL_PRODUCT_SIZES } from "../../data/garments";
import { apiFetch, resolveApiAssetUrl } from "../api";
import { notifyDbChange, readStorage, STORAGE_KEYS } from "./storage";

function normalizeProductAssets(product: Product): Product {
  return {
    ...product,
    image: resolveApiAssetUrl(product.image),
    gallery: (product.gallery || []).map(resolveApiAssetUrl)
  };
}

export const PRODUCT_SIZES: ProductSize[] = [...ALL_PRODUCT_SIZES, "S", "M", "L", "XL"];

let productsCache: Product[] = [];

const TEST_CATEGORY_NAMES = {
  men: "Men Test",
  women: "Women Test",
  accessories: "Accessories Test"
} as const;

function createLocalTestProducts(): Product[] {
  const now = new Date().toISOString();
  const categories = ["men", "women", "accessories"] as const;

  return categories.flatMap((category) =>
    Array.from({ length: 50 }, (_, index) => {
      const number = index + 1;
      const sizes: ProductSize[] = ["28", "30", "32", "34", "36"];
      return {
        id: `local-test-${category}-${number}`,
        slug: `local-test-${category}-${number}`,
        title: `${TEST_CATEGORY_NAMES[category]} Product ${number}`,
        category,
        color: ["Olive", "Charcoal", "Sand", "Navy", "Brown"][index % 5],
        price: 1999 + (index % 12) * 100,
        specs: "Local infinite-scroll test product",
        description: `Local test product ${number} in the ${category} category.`,
        image: "https://placehold.co/600x800/EAE3D2/1C1A17?text=LOCAL+TEST",
        sizes,
        stock: Object.fromEntries(
          sizes.map((size) => [size, 10 + ((index + sizes.indexOf(size)) % 8)])
        ) as Record<ProductSize, number>,
        featured: index < 8,
        published: true,
        createdAt: now,
        updatedAt: now
      };
    })
  );
}

export function getTotalStock(product: Product): number {
  return product.sizes.reduce((sum, size) => sum + (product.stock[size] || 0), 0);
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
): Record<ProductSize, boolean> {
  return Object.fromEntries(
    PRODUCT_SIZES.map((size) => [
      size,
      product.sizes.includes(size) && (product.stock[size] || 0) > 0
    ])
  ) as Record<ProductSize, boolean>;
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function readProductsSync(): Product[] {
  return productsCache;
}

export async function listProducts(): Promise<Product[]> {
  const session = readStorage<{ role?: string } | null>(STORAGE_KEYS.SESSION, null);
  let items: Product[];
  try {
    if (session?.role === "admin") {
      try {
        items = await apiFetch<Product[]>("/api/admin/products", { auth: true });
      } catch {
        items = await apiFetch<Product[]>("/api/products");
      }
    } else {
      items = await apiFetch<Product[]>("/api/products");
    }
  } catch {
    items = createLocalTestProducts();
  }
  productsCache = items.map(normalizeProductAssets);
  return productsCache;
}

export async function listPublishedProducts(): Promise<Product[]> {
  const items = (await apiFetch<Product[]>("/api/products")).map(normalizeProductAssets);
  const session = readStorage<{ role?: string } | null>(STORAGE_KEYS.SESSION, null);
  if (session?.role !== "admin") {
    productsCache = items;
  }
  return items;
}

export async function getProductById(id: string): Promise<Product | null> {
  try {
    const product = await apiFetch<Product>(`/api/products/${encodeURIComponent(id)}`);
    return normalizeProductAssets(product);
  } catch {
    return null;
  }
}

export interface ProductInput {
  title: string;
  slug: string;
  category: Product["category"];
  color: string;
  price: number;
  compareAtPrice?: number;
  shippingCost?: number | null;
  specs: string;
  description: string;
  image: string;
  gallery?: string[];
  sizes: ProductSize[];
  stock: Record<ProductSize, number>;
  featured: boolean;
  published: boolean;
}

async function resolveUploadedImage(src: string): Promise<string> {
  if (!src.startsWith("data:image/")) return src;
  const uploaded = await apiFetch<{ url: string }>("/api/admin/uploads", {
    method: "POST",
    auth: true,
    body: JSON.stringify({ dataUrl: src })
  });
  return uploaded.url;
}

async function resolveProductImages(
  image: string | undefined,
  gallery: string[] | undefined
): Promise<{ image?: string; gallery?: string[] }> {
  const resolvedImage =
    image !== undefined ? await resolveUploadedImage(image) : undefined;
  const resolvedGallery =
    gallery !== undefined
      ? await Promise.all(gallery.map((g) => resolveUploadedImage(g)))
      : undefined;
  return { image: resolvedImage, gallery: resolvedGallery };
}

export async function createProduct(
  input: ProductInput,
  _actor: AdminActor
): Promise<Product> {
  void _actor;
  const { image, gallery } = await resolveProductImages(input.image, input.gallery);
  const created = normalizeProductAssets(
    await apiFetch<Product>("/api/admin/products", {
      method: "POST",
      auth: true,
      body: JSON.stringify({
        ...input,
        image: image ?? input.image,
        gallery: gallery ?? input.gallery ?? []
      })
    })
  );
  productsCache = [created, ...productsCache];
  notifyDbChange(STORAGE_KEYS.PRODUCTS);
  return created;
}

export async function updateProduct(
  id: string,
  patch: Partial<ProductInput>,
  _actor: AdminActor
): Promise<Product> {
  void _actor;
  const { image, gallery } = await resolveProductImages(patch.image, patch.gallery);
  const updated = normalizeProductAssets(
    await apiFetch<Product>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({
          ...patch,
          ...(image !== undefined ? { image } : {}),
          ...(gallery !== undefined ? { gallery } : {})
        })
      }
    )
  );
  productsCache = productsCache.map((p) => (p.id === id ? updated : p));
  notifyDbChange(STORAGE_KEYS.PRODUCTS);
  return updated;
}

export async function duplicateProduct(
  id: string,
  _actor: AdminActor
): Promise<Product> {
  void _actor;
  const copy = normalizeProductAssets(
    await apiFetch<Product>(
      `/api/admin/products/${encodeURIComponent(id)}/duplicate`,
      {
        method: "POST",
        auth: true
      }
    )
  );
  productsCache = [copy, ...productsCache];
  notifyDbChange(STORAGE_KEYS.PRODUCTS);
  return copy;
}

export async function deleteProduct(id: string, _actor: AdminActor): Promise<void> {
  void _actor;
  await apiFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: true
  });
  productsCache = productsCache.filter((p) => p.id !== id);
  notifyDbChange(STORAGE_KEYS.PRODUCTS);
}

export async function bulkUpdateProducts(
  ids: string[],
  patch: { published?: boolean },
  _actor: AdminActor
): Promise<Product[]> {
  void _actor;
  const next = (
    await apiFetch<Product[]>("/api/admin/products/bulk-publish", {
      method: "POST",
      auth: true,
      body: JSON.stringify({ ids, published: Boolean(patch.published) })
    })
  ).map(normalizeProductAssets);
  productsCache = next;
  notifyDbChange(STORAGE_KEYS.PRODUCTS);
  return next;
}

export async function bulkDeleteProducts(
  ids: string[],
  _actor: AdminActor
): Promise<void> {
  void _actor;
  await apiFetch("/api/admin/products/bulk-delete", {
    method: "POST",
    auth: true,
    body: JSON.stringify({ ids })
  });
  const idSet = new Set(ids);
  productsCache = productsCache.filter((p) => !idSet.has(p.id));
  notifyDbChange(STORAGE_KEYS.PRODUCTS);
}

export async function updateStockBulk(
  updates: { productId: string; stock: Record<ProductSize, number> }[],
  _actor: AdminActor
): Promise<Product[]> {
  void _actor;
  const next = (
    await apiFetch<Product[]>("/api/admin/inventory", {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ updates })
    })
  ).map(normalizeProductAssets);
  productsCache = next;
  notifyDbChange(STORAGE_KEYS.PRODUCTS);
  return next;
}
