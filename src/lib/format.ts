import type { Garment, StockStatus, WaistSize } from "../data/garments";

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
