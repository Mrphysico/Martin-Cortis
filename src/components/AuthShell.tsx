import type { ReactNode } from "react";

interface AuthShellProps {
  children: ReactNode;
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <section className="bg-newsprint py-14 sm:py-20 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Editorial Left Panel (Desktop Only) */}
        <div className="hidden lg:flex lg:col-span-6 relative rounded overflow-hidden border border-ruleLine bg-[#E6E7E9] min-h-[540px]">
          <img
            src="/assets/hero-banner.webp"
            alt="Rider beside an adventure motorcycle on a misty mountain road"
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: "75% center" }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.12) 45%, rgba(29,29,29,0.62) 100%)"
            }}
          />
          <div className="relative z-10 flex flex-col justify-between p-8 w-full">
            <div className="inline-flex items-center gap-2.5">
              <svg className="w-5 h-6 text-ink shrink-0" viewBox="0 0 28 34" fill="currentColor" aria-hidden="true">
                <path d="M14 2L16.5 7.5L14 10L11.5 7.5L14 2Z" />
                <path d="M12.5 11H15.5L17.5 29H10.5L12.5 11Z" />
                <path d="M9 14L20 11.5L19.5 13.5L9.5 16L9 14Z" />
                <rect x="8.5" y="30" width="11" height="2" rx="0.5" />
              </svg>
              <span className="font-crest text-sm leading-[1.05] tracking-[0.18em] uppercase text-ink font-semibold">
                MARTIN<br />CORTIS
              </span>
            </div>

            <p className="font-serif italic text-xl text-white leading-snug max-w-xs drop-shadow">
              “Built for rides, treks, flights and long workdays.”
            </p>
          </div>
        </div>

        {/* Form Card Column */}
        <div className="lg:col-span-6 flex items-center justify-center">
          <div className="w-full max-w-md bg-newsprint border border-ruleLine rounded p-6 sm:p-8">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
