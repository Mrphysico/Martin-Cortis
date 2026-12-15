# MARTIN CORTIS — Men Women & Accessories

Editorial storefront for **Martin Cortis**, built with **Vite**, **React 18**, **TypeScript**, and **Tailwind CSS v3.4**. Designed around a crisp newsprint-and-terracotta palette with multi-page category routing, catalog filtering, garment quick-view modals, member authentication, a slide-over shopping bag drawer, and a draggable before/after shirt comparison slider.

## Features

- **Editorial Header & Navigation** — Sticky header with brand crest, category links (`/men`, `/women`, `/accessories`, `/#our-story`), expandable search bar shared across pages, mobile dropdown navigation, `Track Order` trigger, account/login link with active session indicator, and persistent bag counter badge.
- **Dedicated Category Pages (React Router v6)** — Separate routes for `/`, `/men` (Mens Engineered Cargos), `/women` (Women Lightweight Cargos), `/accessories` (Accessories & Utility Trousers), `/login`, `/signup`, `/account`, and `*` (Not Found), with automatic scroll-to-top and `/#our-story` hash scrolling.
- **Filterable Garment Ledger** — Live filtering by waist size (`28"`–`36"`), color/fabric/title search, availability (`In Stock Only` vs. `Show All (incl. Sold Out)`), and price sorting (`Featured`, `Low to High`, `High to Low`), plus per-card waist pill selection and `+ Add` quick-add.
- **Quick-View Garment Modal** — Full garment specifications, 5-column waist selector with unavailable sizes struck through, quantity stepper (`1`–`8`), sold-out state handling, body scroll lock, and `Escape` / backdrop dismissal.
- **Slide-Over Shopping Bag Drawer** — Persistent bag across routes with line-item quantity steppers and removal, live INR (`₹`) subtotal, dynamic free-shipping threshold tracker (`₹1,999`), and `Proceed to Dispatch` confirmation state.
- **Member Authentication (Demo)** — Client-side login (`/login` with password Show/Hide toggle, "Forgot password?", and One-Time Code flow), sign-up (`/signup` with Indian `+91` mobile chip and validation), and `/account` view backed by `src/lib/auth.ts` (`localStorage` + Web Crypto SHA-256 hashing).
- **Before/After Comparison Slider** — Pointer-captured mouse/touch drag slider (`--p` CSS variable) with dynamic spec card fading and keyboard `ArrowLeft` / `ArrowRight` support.

## Tech Stack

- **Framework:** React 18 + TypeScript
- **Routing:** React Router v6 (`react-router-dom`)
- **Build Tool:** Vite
- **Styling:** Tailwind CSS v3.4 (`tailwind.config.js` custom `newsprint`, `ink`, `ruleLine`, `rust` tokens + Google Fonts `Playfair Display`, `Cormorant Garamond`, `Inter`)

## Project Structure

```text
├── index.html                  # Document shell & Google Fonts
├── public/assets/              # Local hero and comparison slider imagery
├── reference/reference.html    # Original static HTML reference
├── tailwind.config.js          # Custom newsprint & terracotta design tokens
├── vercel.json                 # SPA fallback rewrite for Vercel hosting
└── src/
    ├── main.tsx
    ├── App.tsx                 # Providers, BrowserRouter, ScrollToTop & Routes
    ├── index.css               # Tailwind directives + custom hero/overlay/slider CSS
    ├── data/garments.ts        # Catalog inventory (GARMENTS), waist sizes & category slugs
    ├── lib/
    │   ├── auth.ts             # Demo auth service & field validators
    │   └── format.ts           # INR formatting, default waist, badge & category helpers
    ├── context/
    │   ├── AuthContext.tsx     # Auth session state (user, login, signup, logout)
    │   └── StoreContext.tsx    # Shared bag, header search, modal & drawer state
    ├── pages/
    │   ├── HomePage.tsx
    │   ├── CategoryPage.tsx
    │   ├── LoginPage.tsx
    │   ├── SignupPage.tsx
    │   ├── AccountPage.tsx
    │   └── NotFoundPage.tsx
    └── components/
        ├── Layout.tsx
        ├── ScrollToTop.tsx
        ├── Header.tsx
        ├── Hero.tsx
        ├── Catalog.tsx
        ├── GarmentCard.tsx
        ├── CompareSlider.tsx
        ├── OurStory.tsx
        ├── Footer.tsx
        ├── ProductModal.tsx
        └── BagDrawer.tsx
```

## Getting Started

```bash
npm install
npm run dev
```

### Other Scripts

```bash
npm run build     # Type-check with tsc and build production bundle
npm run preview   # Preview the production build locally
npm run lint      # Run ESLint across the workspace
```

## Deployment (SPA Fallback)

Deep links such as `/admin`, `/women`, `/men`, `/login`, and `/signup` require SPA fallback rewrites to `/index.html` when deployed to static hosts:

- **Vercel:** Included in `vercel.json` (`"source": "/(.*)" -> "destination": "/index.html"`).
- **Render:** Included in `render.yaml` as a catch-all rewrite. For an existing Render static site not managed by a Blueprint, add a dashboard rewrite rule with source `/*` and destination `/index.html`.
- **Netlify:** Included in `public/_redirects` (`/* /index.html 200`).

## Admin demo

- **Admin login:** `admin@martincortis.com` / `Admin@123`
- The admin panel is available at `/admin`. Demo accounts, products, stock, orders, coupons, and store settings are stored in this browser's `localStorage`; clearing browser storage or using another browser starts a separate demo.
- Repository functions live in `src/lib/db/`. Replace those localStorage-backed functions with calls to an authenticated API to connect a real backend. Client-side authentication and role checks are for demonstration only and do not provide production security.
