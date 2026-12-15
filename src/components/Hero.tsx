import { Link } from "react-router-dom";

export function Hero() {
  return (
    <section className="relative border-b border-ruleLine overflow-hidden bg-white" aria-label="Engineered Cargos">
      {/* Right-Weighted Mountain Rider Composition with Open Sky on Left */}
      <div className="hero-section">
        <img
          src="/assets/hero-banner.webp"
          alt="Bearded rider in black t-shirt, olive cargo pants, and brown boots standing beside an adventure motorcycle on a misty mountain road"
          className="hero-banner-img"
        />

        {/* Subtle Left-Only Gradient behind text */}
        <div className="hero-newsprint-wash"></div>

        {/* Left-Aligned, Vertically Centered Content Block */}
        <div className="relative z-[2] max-w-[1400px] w-full mx-auto px-6 sm:px-10 lg:px-16">
          <div className="max-w-[440px]">
            <p className="hero-text-halo text-[11px] uppercase tracking-[0.18em] text-[#555555] font-medium mb-3.5">
              CARGO PANTS
            </p>

            <h1 className="hero-text-halo font-crest text-[clamp(44px,4.5vw,64px)] leading-[1.05] font-medium text-[#1D1D1D] tracking-[-0.015em] mb-4">
              Wherever you go,<br />go bold.
            </h1>

            <p className="hero-text-halo text-[15px] text-[#3D3D3D] leading-[1.6] max-w-[370px] mb-7">
              Built for rides, treks, flights and long workdays. One cargo that keeps up with you.
            </p>

            <div>
              <Link
                to="/men"
                className="inline-flex items-center justify-center px-[26px] py-[13px] rounded-[2px] bg-[#B84A1A] hover:bg-[#9A3B12] text-white text-[13px] font-medium tracking-[0.02em] transition-colors"
              >
                Shop Engineered Cargos
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Trust & Dispatch Bar */}
      <div className="border-t border-[#E5E5E5] bg-white">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5E5]">
          {/* Item 1 */}
          <div className="px-6 py-4 sm:py-5 flex items-center justify-start lg:justify-center gap-3.5">
            <svg className="w-6 h-6 text-rust shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <circle cx="9" cy="8" r="3" />
              <circle cx="16.5" cy="9" r="2.5" />
              <path strokeLinecap="round" d="M3.5 18.5c1-2.8 3.2-4 5.5-4s4.5 1.2 5.5 4" />
              <path strokeLinecap="round" d="M14.5 18.5c.7-2 2.1-3 3.8-3 1.2 0 2.3.5 3.2 1.8" />
            </svg>
            <div>
              <p className="text-[15px] font-medium text-ink leading-tight">2 lakh+</p>
              <p className="text-xs text-inkMuted mt-0.5">customers so far</p>
            </div>
          </div>

          {/* Item 2 */}
          <div className="px-6 py-4 sm:py-5 flex items-center justify-start lg:justify-center gap-3.5">
            <svg className="w-6 h-6 text-rust shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinejoin="round" d="M12 3.5l2.6 5.3 5.9.8-4.2 4.1 1 5.8L12 16.8l-5.3 2.7 1-5.8-4.2-4.1 5.9-.8L12 3.5z" />
            </svg>
            <div>
              <p className="text-[15px] font-medium text-ink leading-tight">4.5</p>
              <p className="text-xs text-inkMuted mt-0.5">from 2991 reviews</p>
            </div>
          </div>

          {/* Item 3 */}
          <div className="px-6 py-4 sm:py-5 flex items-center justify-start lg:justify-center gap-3.5">
            <svg className="w-6 h-6 text-rust shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 12a8 8 0 108-8c-2.5 0-4.8 1.1-6.3 3L4 9" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5" />
            </svg>
            <div>
              <p className="text-[15px] font-medium text-ink leading-tight">7 days</p>
              <p className="text-xs text-inkMuted mt-0.5">return or exchange</p>
            </div>
          </div>

          {/* Item 4 */}
          <div className="px-6 py-4 sm:py-5 flex items-center justify-start lg:justify-center gap-3.5">
            <svg className="w-6 h-6 text-rust shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinejoin="round" d="M2 7h11v9H2V7zm11 3h4l3 3v3h-7v-6z" />
              <circle cx="6.5" cy="17.5" r="1.8" />
              <circle cx="17" cy="17.5" r="1.8" />
            </svg>
            <div>
              <p className="text-[15px] font-medium text-ink leading-tight">24 hours</p>
              <p className="text-xs text-inkMuted mt-0.5">weekday dispatch</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
