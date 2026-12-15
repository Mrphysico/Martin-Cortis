import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useStore } from "../context/StoreContext";

export function Header() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    totalUnits,
    headerSearchQuery,
    setHeaderSearchQuery,
    isSearchOpen,
    toggleSearchBar,
    isMobileMenuOpen,
    toggleMobileMenu,
    closeMobileMenu,
    openBagDrawer
  } = useStore();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  // Close user dropdown on route change
  useEffect(() => {
    setIsUserMenuOpen(false);
  }, [location.pathname]);

  // Close user dropdown on Escape or click outside
  useEffect(() => {
    if (!isUserMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isUserMenuOpen]);

  const handleOurStoryClick = () => {
    closeMobileMenu();
    if (location.pathname === "/") {
      document.getElementById("our-story")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleLogoClick = () => {
    closeMobileMenu();
    if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleTrackOrder = () => {
    closeMobileMenu();
    navigate(user ? "/account/orders" : "/track");
  };

  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/signup";
  const accountLinkState = !user && !isAuthPage ? { from: location } : undefined;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#EAEAEA]">
      <div className="max-w-[1400px] mx-auto px-3 min-[380px]:px-4 sm:px-6 lg:px-10 h-[72px] grid grid-cols-[auto_1fr_auto] min-[380px]:grid-cols-[1fr_auto_1fr] items-center">
        {/* Left Navigation Links (Desktop) */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6 text-[13px] text-[#1D1D1D] min-w-0">
          <NavLink
            to="/men"
            className={({ isActive }) =>
              `nav-link hover:text-rust transition-colors cursor-pointer${
                isActive ? " text-rust" : ""
              }`
            }
          >
            Mens
          </NavLink>
          <NavLink
            to="/women"
            className={({ isActive }) =>
              `nav-link hover:text-rust transition-colors cursor-pointer${
                isActive ? " text-rust" : ""
              }`
            }
          >
            Women
          </NavLink>
          <NavLink
            to="/accessories"
            className={({ isActive }) =>
              `nav-link hover:text-rust transition-colors cursor-pointer${
                isActive ? " text-rust" : ""
              }`
            }
          >
            Accessories
          </NavLink>
          <Link
            to="/#our-story"
            onClick={handleOurStoryClick}
            className="hover:text-rust transition-colors"
          >
            Our story
          </Link>
        </nav>

        {/* Mobile Menu Button (Left on Mobile/Tablet) */}
        <div className="flex lg:hidden items-center min-w-0">
          <button
            id="mobile-menu-btn"
            type="button"
            aria-label="Open menu"
            onClick={toggleMobileMenu}
            className="p-2 rounded border border-ruleLine text-ink hover:bg-newsprintWarm"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>

        {/* Center Brand Crest & Stacked Wordmark */}
        <div className="flex justify-center">
          <Link
            to="/"
            onClick={handleLogoClick}
            className="inline-flex items-center gap-2 sm:gap-2.5 group whitespace-nowrap shrink-0"
            aria-label="Martin Cortis Home"
          >
            <svg className="w-5 h-6 sm:w-6 sm:h-7 text-ink shrink-0" viewBox="0 0 28 34" fill="currentColor" aria-hidden="true">
              <path d="M14 2L16.5 7.5L14 10L11.5 7.5L14 2Z" />
              <path d="M12.5 11H15.5L17.5 29H10.5L12.5 11Z" />
              <path d="M9 14L20 11.5L19.5 13.5L9.5 16L9 14Z" />
              <rect x="8.5" y="30" width="11" height="2" rx="0.5" />
            </svg>
            <span className="font-crest text-[13px] min-[380px]:text-base sm:text-lg leading-[1.05] tracking-[0.18em] uppercase text-ink font-semibold text-left">
              MARTIN<br />CORTIS
            </span>
          </Link>
        </div>

        {/* Right Utility Icons: Track Order, Search, Admin (admins), Account, Bag */}
        <div className="flex items-center justify-end gap-0 sm:gap-3 min-w-0">
          <button
            id="open-order-btn"
            type="button"
            aria-label="Track order"
            onClick={handleTrackOrder}
            className="hidden md:inline-flex items-center px-2 py-2 text-[13px] text-ink hover:text-rust transition-colors cursor-pointer whitespace-nowrap"
          >
            Track Order
          </button>

          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="hidden md:inline-flex items-center px-2 py-1.5 rounded border border-ruleLine text-[12px] font-medium text-ink hover:border-ink hover:text-rust transition-colors whitespace-nowrap"
            >
              Admin
            </Link>
          )}

          <button
            id="toggle-search-btn"
            type="button"
            aria-label="Search garments"
            onClick={toggleSearchBar}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2.5 sm:p-2 rounded text-ink hover:text-rust transition-colors cursor-pointer"
          >
            <svg className="w-[19px] h-[19px]" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
            </svg>
          </button>

          {user ? (
            <div ref={userMenuRef} className="relative">
              <button
                id="open-account-btn"
                type="button"
                aria-label="Customer account"
                aria-expanded={isUserMenuOpen}
                aria-haspopup="menu"
                onClick={() => setIsUserMenuOpen((prev) => !prev)}
                className="relative min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2.5 sm:p-2 rounded text-ink hover:text-rust transition-colors cursor-pointer"
              >
                <svg className="w-[19px] h-[19px]" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                  <circle cx="12" cy="8" r="3.5" />
                  <path strokeLinecap="round" d="M5 19.5c1.5-3.5 4.2-5 7-5s5.5 1.5 7 5" />
                </svg>
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rust ring-2 ring-white"
                />
              </button>

              {isUserMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2 w-48 bg-newsprint border border-ruleLine rounded shadow-lg py-1.5 z-50 text-xs"
                >
                  <div className="px-3.5 py-2 border-b border-ruleLine/70">
                    <p className="font-medium text-ink truncate">{user.name}</p>
                    <p className="text-[11px] text-inkMuted truncate">{user.email || `+91 ${user.mobile}`}</p>
                  </div>
                  <Link
                    role="menuitem"
                    to="/account/orders"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="block px-3.5 py-2 text-ink hover:bg-newsprintWarm hover:text-rust transition-colors"
                  >
                    My Orders
                  </Link>
                  <Link
                    role="menuitem"
                    to="/account/profile"
                    onClick={() => setIsUserMenuOpen(false)}
                    className="block px-3.5 py-2 text-ink hover:bg-newsprintWarm hover:text-rust transition-colors"
                  >
                    My Profile
                  </Link>
                  {user.role === "admin" && (
                    <Link
                      role="menuitem"
                      to="/admin"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="block px-3.5 py-2 text-rust font-medium hover:bg-newsprintWarm transition-colors"
                    >
                      Admin Panel
                    </Link>
                  )}
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      logout();
                      navigate("/", { replace: true });
                    }}
                    className="block w-full text-left px-3.5 py-2 border-t border-ruleLine/70 mt-1 text-inkMuted hover:text-ink hover:bg-newsprintWarm cursor-pointer"
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              id="open-account-btn"
              to="/login"
              state={accountLinkState}
              aria-label="Customer account"
              className="relative min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2.5 sm:p-2 rounded text-ink hover:text-rust transition-colors cursor-pointer"
            >
              <svg className="w-[19px] h-[19px]" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="3.5" />
                <path strokeLinecap="round" d="M5 19.5c1.5-3.5 4.2-5 7-5s5.5 1.5 7 5" />
              </svg>
            </Link>
          )}

          <button
            id="open-bag-btn"
            type="button"
            aria-label="Open shopping bag"
            onClick={openBagDrawer}
            className="relative min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2.5 sm:p-2 rounded text-ink hover:text-rust transition-colors cursor-pointer"
          >
            <svg className="w-[19px] h-[19px]" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
              <path d="M6 8h12l1 12H5L6 8z" />
              <path strokeLinecap="round" d="M9 8V6a3 3 0 016 0v2" />
            </svg>
            <span
              id="header-bag-count"
              className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rust text-newsprint text-[10px] font-semibold flex items-center justify-center"
            >
              {totalUnits}
            </span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      <div
        id="header-search-bar"
        className={`${isSearchOpen ? "" : "hidden "}border-t border-ruleLine bg-newsprintWarm px-4 sm:px-6 lg:px-10 py-3`}
      >
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <input
            ref={searchInputRef}
            id="header-search-input"
            type="text"
            value={headerSearchQuery}
            onChange={(e) => setHeaderSearchQuery(e.target.value)}
            placeholder="Search available cargos, olive ripstop, lightweight trousers, waist size..."
            className="flex-1 px-3.5 py-2 rounded bg-newsprint border border-ruleLine text-sm text-ink placeholder:text-inkMuted focus:outline-none focus:border-ink"
          />
          <button
            id="clear-search-btn"
            type="button"
            onClick={() => setHeaderSearchQuery("")}
            className="px-3 py-2 text-xs uppercase tracking-wider text-inkMuted hover:text-ink cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      <div
        id="mobile-menu"
        className={`${isMobileMenuOpen ? "" : "hidden "}lg:hidden border-t border-ruleLine bg-newsprint px-4 py-3 space-y-1`}
      >
        <NavLink
          to="/men"
          onClick={closeMobileMenu}
          className={({ isActive }) =>
            `mobile-nav-btn block w-full text-left py-2.5 text-sm border-b border-ruleLine/60${
              isActive ? " text-rust" : ""
            }`
          }
        >
          Mens
        </NavLink>
        <NavLink
          to="/women"
          onClick={closeMobileMenu}
          className={({ isActive }) =>
            `mobile-nav-btn block w-full text-left py-2.5 text-sm border-b border-ruleLine/60${
              isActive ? " text-rust" : ""
            }`
          }
        >
          Women
        </NavLink>
        <NavLink
          to="/accessories"
          onClick={closeMobileMenu}
          className={({ isActive }) =>
            `mobile-nav-btn block w-full text-left py-2.5 text-sm border-b border-ruleLine/60${
              isActive ? " text-rust" : ""
            }`
          }
        >
          Accessories
        </NavLink>
        <Link
          to="/#our-story"
          onClick={handleOurStoryClick}
          className="mobile-nav-btn block py-2.5 text-sm border-b border-ruleLine/60"
        >
          Our story
        </Link>
        <button
          type="button"
          onClick={handleTrackOrder}
          className="mobile-nav-btn block w-full text-left py-2.5 text-sm md:hidden border-b border-ruleLine/60"
        >
          Track Order
        </button>
        {user?.role === "admin" && (
          <Link
            to="/admin"
            onClick={closeMobileMenu}
            className="mobile-nav-btn block py-2.5 text-sm font-medium text-rust"
          >
            Admin
          </Link>
        )}
      </div>
    </header>
  );
}
