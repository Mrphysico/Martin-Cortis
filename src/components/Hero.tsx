import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

export function Hero() {
  const heroRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoError, setVideoError] = useState(false);

  const [videoSrc] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return "/assets/hero-loop.mp4";
    }
    return window.matchMedia("(max-width: 768px)").matches
      ? "/assets/hero-loop-720.mp4"
      : "/assets/hero-loop.mp4";
  });

  const prefersReducedMotionOnInit =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const video = videoRef.current;
    const heroEl = heroRef.current;
    if (!video || !heroEl || videoError) return;

    // Ensure muted and playsInline are set as real DOM properties for reliable autoplay
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    const motionQuery =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    let isInView = true;

    const syncPlayback = () => {
      const prefersReduced = motionQuery ? motionQuery.matches : false;
      if (prefersReduced || document.hidden || !isInView) {
        video.pause();
        return;
      }

      try {
        video.muted = true;
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            // Autoplay blocked by browser policy; poster remains visible.
          });
        }
      } catch {
        // Ignore synchronous playback failure; poster remains visible.
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInView = entry.isIntersecting;
        syncPlayback();
      },
      { threshold: 0 }
    );
    observer.observe(heroEl);

    const handleVisibilityChange = () => {
      syncPlayback();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleMotionChange = () => {
      syncPlayback();
    };
    if (motionQuery && typeof motionQuery.addEventListener === "function") {
      motionQuery.addEventListener("change", handleMotionChange);
    }

    syncPlayback();

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (motionQuery && typeof motionQuery.removeEventListener === "function") {
        motionQuery.removeEventListener("change", handleMotionChange);
      }
    };
  }, [videoError]);

  return (
    <section className="relative border-b border-ruleLine overflow-hidden bg-white" aria-label="Engineered Cargos">
      {/* Hero Composition */}
      <div
        ref={heroRef}
        className="hero-section min-h-[560px] h-[82svh] max-h-[720px] md:min-h-[640px] md:h-auto md:max-h-none items-end md:items-center pb-10 md:pb-0"
      >
        {videoError ? (
          <img
            src="/assets/hero-banner.webp"
            alt="Bearded rider in black t-shirt, olive cargo pants, and brown boots standing beside an adventure motorcycle on a misty mountain road"
            className="hero-banner-img"
          />
        ) : (
          <video
            ref={videoRef}
            className="hero-banner-img"
            src={videoSrc}
            poster="/assets/hero-poster.webp"
            autoPlay={!prefersReducedMotionOnInit}
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            tabIndex={-1}
            onError={() => setVideoError(true)}
          />
        )}

        {/* Dark Scrim for High-Contrast White Typography */}
        <div className="hero-newsprint-wash"></div>

        {/* Left-Aligned Content Block */}
        <div className="relative z-[2] max-w-[1400px] w-full mx-auto px-6 md:px-10 lg:px-16">
          <div className="w-full md:max-w-[440px]">
            <p className="hero-text-halo text-[11px] uppercase tracking-[0.18em] text-white/85 font-medium mb-3.5">
              <span className="inline-block w-8 h-px bg-rust align-middle mr-3" />
              CARGO PANTS
            </p>

            <h1 className="hero-text-halo font-crest text-[clamp(40px,11vw,48px)] sm:text-[clamp(44px,4.5vw,64px)] leading-[1.05] font-medium text-white tracking-[-0.015em] mb-4">
              Wherever you go,<br />go bold.
            </h1>

            <p className="hero-text-halo text-[14px] sm:text-[15px] text-white/90 leading-[1.65] max-w-[340px] sm:max-w-[370px] mb-7">
              Built for rides, treks, flights and long workdays. One cargo that keeps up with you.
            </p>

            <div>
              <Link
                to="/men"
                className="inline-flex w-full sm:w-auto items-center justify-center px-[26px] py-[14px] sm:py-[13px] rounded-[2px] bg-[#B84A1A] hover:bg-[#9A3B12] text-white text-[13px] font-medium tracking-[0.02em] shadow-[0_6px_20px_rgba(0,0,0,0.25)] transition-colors"
              >
                Shop Engineered Cargos
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Trust & Dispatch Bar (2x2 on Mobile/Tablet, 4-Col on Desktop) */}
      <div className="border-t border-[#E5E5E5] bg-white">
        <div className="max-w-[1400px] mx-auto grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4">
          {/* Item 1 */}
          <div className="px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-start lg:justify-center gap-3 sm:gap-3.5">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-rust shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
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
          <div className="px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-start lg:justify-center gap-3 sm:gap-3.5 border-l border-[#E5E5E5]">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-rust shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinejoin="round" d="M12 3.5l2.6 5.3 5.9.8-4.2 4.1 1 5.8L12 16.8l-5.3 2.7 1-5.8-4.2-4.1 5.9-.8L12 3.5z" />
            </svg>
            <div>
              <p className="text-[15px] font-medium text-ink leading-tight">4.5</p>
              <p className="text-xs text-inkMuted mt-0.5">from 2991 reviews</p>
            </div>
          </div>

          {/* Item 3 */}
          <div className="px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-start lg:justify-center gap-3 sm:gap-3.5 border-t lg:border-t-0 lg:border-l border-[#E5E5E5]">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-rust shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 12a8 8 0 108-8c-2.5 0-4.8 1.1-6.3 3L4 9" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5" />
            </svg>
            <div>
              <p className="text-[15px] font-medium text-ink leading-tight">7 days</p>
              <p className="text-xs text-inkMuted mt-0.5">return or exchange</p>
            </div>
          </div>

          {/* Item 4 */}
          <div className="px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-start lg:justify-center gap-3 sm:gap-3.5 border-t border-l lg:border-t-0 border-[#E5E5E5]">
            <svg className="w-5 h-5 sm:w-6 sm:h-6 text-rust shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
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
