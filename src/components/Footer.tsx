import { useStore } from "../context/StoreContext";

export function Footer() {
  const { navigateToCategory } = useStore();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-ruleLine bg-newsprintWarm">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-ruleLine text-xs">
          <div className="space-y-2">
            <span className="font-crest text-lg tracking-[0.18em] uppercase font-semibold text-ink block">
              ITALIAN COLONY
            </span>
            <p className="text-inkMuted leading-relaxed">
              Engineered cargos &amp; everyday utility trousers built for rides, treks, flights, and long workdays.
            </p>
          </div>

          <div>
            <h4 className="uppercase tracking-wider font-semibold text-ink mb-2">Collections</h4>
            <ul className="space-y-1.5 text-inkMuted">
              <li>
                <button
                  type="button"
                  data-nav-cat="Engineered Cargos"
                  onClick={() => navigateToCategory("Engineered Cargos")}
                  className="hover:text-ink cursor-pointer"
                >
                  Mens (280 GSM)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  data-nav-cat="Lightweight Cargos"
                  onClick={() => navigateToCategory("Lightweight Cargos")}
                  className="hover:text-ink cursor-pointer"
                >
                  Women (210 GSM)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  data-nav-cat="Trousers"
                  onClick={() => navigateToCategory("Trousers")}
                  className="hover:text-ink cursor-pointer"
                >
                  Accessories
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="uppercase tracking-wider font-semibold text-ink mb-2">Dispatch &amp; Support</h4>
            <ul className="space-y-1.5 text-inkMuted">
              <li>24-hour weekday dispatch</li>
              <li>7-day hassle-free return or exchange</li>
              <li>Free shipping on orders above ₹1,999</li>
            </ul>
          </div>

          <div>
            <h4 className="uppercase tracking-wider font-semibold text-ink mb-2">Customer Desk</h4>
            <p className="text-inkMuted">support@italiancolony.com</p>
            <p className="text-inkMuted mt-1">Mon – Sat: 10:00 AM – 7:00 PM IST</p>
            <a href="#top" className="inline-block mt-3 underline underline-offset-4 text-rust font-medium">
              Back to top &uarr;
            </a>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-inkMuted">
          <p>
            &copy; <span id="footer-year">{currentYear}</span> Italian Colony. All rights reserved.
          </p>
          <p>Printed in Newsprint Edition &bull; Ready-to-Ship Inventory</p>
        </div>
      </div>
    </footer>
  );
}
