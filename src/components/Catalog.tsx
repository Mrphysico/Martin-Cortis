import {
  useStore,
  type CategoryFilter,
  type SortOption,
  type WaistFilter
} from "../context/StoreContext";
import { getCategoryLabel } from "../lib/format";
import { GarmentCard } from "./GarmentCard";

const CATEGORY_TABS: { value: CategoryFilter; label: string }[] = [
  { value: "All", label: "All Available" },
  { value: "Engineered Cargos", label: "Mens" },
  { value: "Lightweight Cargos", label: "Women" },
  { value: "Trousers", label: "Accessories" }
];

export function Catalog() {
  const {
    selectedCategory,
    setSelectedCategory,
    selectedWaist,
    setSelectedWaist,
    inStockOnly,
    setInStockOnly,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    filteredGarments,
    resetAllFilters
  } = useStore();

  const catLabel =
    selectedCategory === "All"
      ? "all categories"
      : getCategoryLabel(selectedCategory);
  const waistLabel = selectedWaist === "All" ? "" : ` • Waist ${selectedWaist}"`;
  const summaryText = `Showing ${filteredGarments.length} ${
    filteredGarments.length === 1 ? "garment" : "garments"
  } in ${catLabel}${waistLabel}${inStockOnly ? " (In Stock Only)" : " (All Stock)"}`;

  return (
    <section id="catalog" className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
      {/* Broadsheet Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-ruleLine">
        <div>
          <span className="text-[11px] uppercase tracking-[0.2em] text-rust font-semibold">
            EDITION NO. 14 &bull; CURRENT STOCK LEDGER
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal text-ink mt-1">
            Available Cargos &amp; Utility Trousers
          </h2>
          <p id="results-summary" className="text-xs text-inkMuted mt-1">
            {summaryText}
          </p>
        </div>

        {/* Availability Switch: In Stock Only vs Show All */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded border border-ruleLine bg-newsprintWarm/80 cursor-pointer select-none">
            <input
              id="in-stock-only-toggle"
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="w-4 h-4 accent-[#B54A1C] rounded cursor-pointer"
            />
            <span className="text-xs font-medium text-ink">In Stock Only</span>
          </label>

          <button
            id="show-all-inventory-btn"
            type="button"
            onClick={() => setInStockOnly(false)}
            className="text-xs underline underline-offset-4 text-inkMuted hover:text-ink cursor-pointer"
          >
            Show All (incl. Sold Out)
          </button>
        </div>
      </div>

      {/* Filter Tabs, Waist Filter & Sort Controls */}
      <div className="py-5 border-b border-ruleLine flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Category Filter Tabs */}
        <div id="category-tabs" className="flex flex-wrap items-center gap-2">
          {CATEGORY_TABS.map((tab) => {
            const isActive = selectedCategory === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                data-category={tab.value}
                onClick={() => setSelectedCategory(tab.value)}
                className={
                  isActive
                    ? "cat-tab active px-3.5 py-2 rounded bg-ink text-newsprint text-xs font-medium cursor-pointer"
                    : "cat-tab px-3.5 py-2 rounded border border-ruleLine text-ink text-xs hover:border-ink cursor-pointer"
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Waist Size Filter + Search + Sort */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <label htmlFor="waist-filter" className="text-xs text-inkMuted">
              Waist:
            </label>
            <select
              id="waist-filter"
              value={selectedWaist}
              onChange={(e) => setSelectedWaist(e.target.value as WaistFilter)}
              className="px-2.5 py-2 rounded bg-newsprint border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink cursor-pointer"
            >
              <option value="All">All Sizes</option>
              <option value="28">28"</option>
              <option value="30">30"</option>
              <option value="32">32"</option>
              <option value="34">34"</option>
              <option value="36">36"</option>
            </select>
          </div>

          <input
            id="catalog-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter color or fabric..."
            aria-label="Filter garments"
            className="w-44 sm:w-52 px-3 py-2 rounded bg-newsprint border border-ruleLine text-xs text-ink placeholder:text-inkMuted focus:outline-none focus:border-ink"
          />

          <select
            id="sort-select"
            aria-label="Sort garments"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3 py-2 rounded bg-newsprint border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Garment Grid */}
      <div
        id="products-grid"
        className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-9"
      >
        {filteredGarments.map((item) => (
          <GarmentCard key={item.id} item={item} />
        ))}
      </div>

      {/* Empty Filter State */}
      <div
        id="empty-state"
        className={`${
          filteredGarments.length === 0 ? "" : "hidden "
        }mt-8 py-14 px-6 text-center border border-ruleLine rounded bg-newsprintWarm/50 space-y-3`}
      >
        <p className="font-serif text-2xl text-ink">No garments match your current filter</p>
        <p className="text-xs text-inkMuted">
          Reset your waist size or search query to view all ready-to-dispatch pieces.
        </p>
        <button
          id="reset-filters-btn"
          type="button"
          onClick={resetAllFilters}
          className="px-4 py-2 rounded bg-rust text-newsprint text-xs font-medium cursor-pointer"
        >
          Reset All Filters
        </button>
      </div>
    </section>
  );
}
