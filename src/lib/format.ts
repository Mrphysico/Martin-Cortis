import type {
  Garment,
  GarmentCategory,
  StockStatus,
  WaistSize
} from "../data/garments";

export type CategoryFilter = "All" | GarmentCategory;
export type WaistFilter = "All" | WaistSize;
export type SortOption = "featured" | "price-asc" | "price-desc";

export function formatINR(num: number): string {
  return "₹" + num.toLocaleString("en-IN");
}

export function getDefaultSize(item: Garment): WaistSize {
  const pref: WaistSize[] = ["32", "30", "34", "28", "36"];
  return pref.find((sz) => item.sizes[sz]) || "32";
}

export function getStockBadgeStyle(status: StockStatus): string {
  if (status === "in_stock") {
    return "bg-[#E6EFE4] text-[#1E4620] border border-[#B7CEB2]";
  }
  if (status === "low_stock") {
    return "bg-[#F7EAD9] text-[#8A3912] border border-[#DFC09C]";
  }
  return "bg-newsprintDeep text-inkMuted border border-ruleLine";
}

export function getCategoryLabel(category: string): string {
  const map: Record<string, string> = {
    "Engineered Cargos": "Mens",
    "Lightweight Cargos": "Women",
    Trousers: "Accessories"
  };
  return map[category] || category;
}

export interface FilterCatalogOptions {
  garments: Garment[];
  category: CategoryFilter;
  waist: WaistFilter;
  inStockOnly: boolean;
  queries: string[];
  sortBy: SortOption;
}

/** Shared filter & sort helper used by both Home catalog and CategoryPage. */
export function filterAndSortGarments({
  garments,
  category,
  waist,
  inStockOnly,
  queries,
  sortBy
}: FilterCatalogOptions): Garment[] {
  const activeQueries = queries
    .map((q) => q.trim().toLowerCase())
    .filter((q) => q.length > 0);

  let list = garments.filter((item) => {
    if (inStockOnly && item.status === "sold_out") return false;
    if (category !== "All" && item.category !== category) return false;
    if (waist !== "All" && !item.sizes[waist]) return false;
    if (activeQueries.length > 0) {
      const hay =
        `${item.title} ${item.color} ${item.specs} ${item.category}`.toLowerCase();
      for (const q of activeQueries) {
        if (!hay.includes(q)) return false;
      }
    }
    return true;
  });

  if (sortBy === "price-asc") {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (sortBy === "price-desc") {
    list = [...list].sort((a, b) => b.price - a.price);
  }

  return list;
}
