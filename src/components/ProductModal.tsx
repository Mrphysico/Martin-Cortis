import { useEffect, useState } from "react";
import { useSettings } from "../context/SettingsContext";
import { useStore } from "../context/StoreContext";
import {
  getProductSizesAvailability,
  getProductStatus,
  getProductStockLabel
} from "../lib/db";
import {
  formatINR,
  getCategoryLabel,
  getStockBadgeStyle
} from "../lib/format";

const MODAL_FALLBACK_IMAGE =
  "https://placehold.co/800x1066/EAE3D2/1C1A17?text=MARTIN+CORTIS";

export function ProductModal() {
  const [selectedImage, setSelectedImage] = useState("");
  const { settings } = useSettings();
  const {
    activeModalItem,
    isProductModalOpen,
    modalChosenSize,
    setModalChosenSize,
    modalQty,
    decModalQty,
    incModalQty,
    closeProductModal,
    addToBag
  } = useStore();

  const status = activeModalItem
    ? getProductStatus(activeModalItem, settings.lowStockThreshold)
    : "in_stock";
  const stockLabel = activeModalItem
    ? getProductStockLabel(activeModalItem, settings.lowStockThreshold)
    : "In Stock";
  const sizesAvail = activeModalItem
    ? getProductSizesAvailability(activeModalItem)
    : null;
  const soldOut = status === "sold_out";
  const images = activeModalItem
    ? [activeModalItem.image, ...(activeModalItem.gallery || [])].filter(Boolean)
    : [];
  useEffect(() => {
    setSelectedImage(activeModalItem?.image || "");
  }, [activeModalItem?.id, activeModalItem?.image]);

  return (
    <div
      id="product-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closeProductModal();
        }
      }}
      className={`overlay-backdrop${
        isProductModalOpen ? " is-open" : ""
      } fixed inset-0 z-50 bg-ink/55 flex items-center justify-center p-4 sm:p-6`}
    >
      <div className="relative w-full max-w-3xl bg-newsprint rounded border border-ruleLine shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <button
          id="close-product-modal"
          type="button"
          aria-label="Close garment details"
          onClick={closeProductModal}
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded bg-newsprint border border-ruleLine text-ink flex items-center justify-center text-lg hover:bg-ink hover:text-newsprint transition-colors cursor-pointer"
        >
          &times;
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left Photo */}
          <div className="md:col-span-6 bg-newsprintWarm aspect-[3/4] md:aspect-auto border-b md:border-b-0 md:border-r border-ruleLine">
            <img
              id="modal-img"
              src={selectedImage || activeModalItem?.image}
              alt={activeModalItem?.title || ""}
              onError={(e) => {
                if (e.currentTarget.src !== MODAL_FALLBACK_IMAGE) {
                  e.currentTarget.src = MODAL_FALLBACK_IMAGE;
                }
              }}
              className="w-full h-full object-cover"
            />
            {images.length > 1 && <div className="flex gap-2 overflow-x-auto border-t border-ruleLine bg-newsprint p-2">{images.map((image, index) => <button key={`${image}-${index}`} type="button" onClick={() => setSelectedImage(image)} className={`h-16 w-12 shrink-0 overflow-hidden rounded border ${selectedImage === image ? "border-ink" : "border-ruleLine"}`} aria-label={`View product image ${index + 1}`}><img src={image} alt="" className="h-full w-full object-cover" /></button>)}</div>}
          </div>

          {/* Right Details */}
          <div className="md:col-span-6 p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 pr-8">
                <span id="modal-category" className="text-[11px] uppercase tracking-wider text-inkMuted">
                  {activeModalItem
                    ? `${getCategoryLabel(activeModalItem.category)} • ${activeModalItem.color}`
                    : "Mens"}
                </span>
                <span
                  id="modal-stock-badge"
                  className={
                    activeModalItem
                      ? `px-2.5 py-0.5 rounded text-[10px] font-semibold ${getStockBadgeStyle(
                          status
                        )}`
                      : "px-2.5 py-0.5 rounded text-[11px] font-medium"
                  }
                >
                  {stockLabel}
                </span>
              </div>

              <div>
                <h3 id="modal-title" className="font-serif text-2xl sm:text-3xl text-ink leading-tight">
                  {activeModalItem ? activeModalItem.title : "Garment Name"}
                </h3>
                <p id="modal-price" className="text-lg font-semibold text-ink mt-1">
                  {activeModalItem ? formatINR(activeModalItem.price) : "₹2,899"}
                </p>
              </div>

              <div
                id="modal-specs"
                className="text-xs text-ink bg-newsprintWarm px-3 py-2 rounded border border-ruleLine font-medium"
              >
                {activeModalItem ? activeModalItem.specs : "8-Pocket Stretch Ripstop • 280 GSM"}
              </div>

              <p id="modal-desc" className="text-xs sm:text-sm text-inkMuted leading-relaxed">
                {activeModalItem ? activeModalItem.description : "Garment description."}
              </p>

              {/* Waist Size Selector */}
              <div className="pt-1">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-ink">Select Size</span>
                  <span className="text-inkMuted">{activeModalItem?.category === "accessories" ? "Choose your fit" : "Waist in inches"}</span>
                </div>
                <div id="modal-size-grid" className="grid grid-cols-5 gap-2">
                  {activeModalItem &&
                    sizesAvail &&
                    activeModalItem.sizes.map((sz) => {
                      const avail = sizesAvail[sz];
                      const isSel = modalChosenSize === sz && avail;
                      if (!avail) {
                        return (
                          <button
                            key={sz}
                            type="button"
                            disabled
                            className="py-2 rounded border border-ruleLine text-xs text-inkMuted/45 line-through cursor-not-allowed"
                          >
                            {sz}
                          </button>
                        );
                      }
                      return (
                        <button
                          key={sz}
                          type="button"
                          data-modal-sz={sz}
                          onClick={() => setModalChosenSize(sz)}
                          className={`py-2 rounded border text-xs font-medium transition-colors cursor-pointer ${
                            isSel
                              ? "bg-ink text-newsprint border-ink"
                              : "bg-newsprint border-ruleLine text-ink hover:border-ink"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Quantity */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-medium text-ink">Quantity</span>
                <div className="inline-flex items-center border border-ruleLine rounded bg-newsprint">
                  <button
                    id="modal-qty-dec"
                    type="button"
                    onClick={decModalQty}
                    className="px-3 py-1.5 text-sm hover:bg-newsprintWarm cursor-pointer"
                  >
                    &minus;
                  </button>
                  <span id="modal-qty-val" className="px-3 py-1.5 text-xs font-mono">
                    {modalQty}
                  </span>
                  <button
                    id="modal-qty-inc"
                    type="button"
                    onClick={incModalQty}
                    className="px-3 py-1.5 text-sm hover:bg-newsprintWarm cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <button
              id="modal-add-btn"
              type="button"
              disabled={Boolean(soldOut)}
              onClick={() => {
                if (!activeModalItem || soldOut) return;
                addToBag(activeModalItem, modalChosenSize, modalQty);
                closeProductModal();
              }}
              className="w-full py-3.5 px-5 rounded bg-rust hover:bg-rustHover text-newsprint text-xs uppercase tracking-[0.15em] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {soldOut ? "Currently Sold Out" : "Add to Bag"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
