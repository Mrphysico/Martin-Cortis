# ITALIAN COLONY — Engineered Cargos & Utility Trousers

Editorial storefront for **Italian Colony**, built with **Vite**, **React 18**, **TypeScript**, and **Tailwind CSS v3.4**. Designed around a crisp newsprint-and-terracotta palette with interactive catalog filtering, garment quick-view modals, a slide-over shopping bag drawer, and a draggable before/after shirt comparison slider.

## Features

- **Editorial Header & Navigation** — Sticky header with brand crest, category quick-jump links (`Mens`, `Women`, `Accessories`, `Our story`), expandable search bar synced with the catalog filter, mobile dropdown navigation, `Track Order` trigger, account modal trigger, and live bag counter badge.
- **Hero & Trust Bar** — Full-bleed mountain rider hero banner paired with a 4-column dispatch & review summary bar.
- **Filterable Garment Ledger** — Live filtering by collection category, waist size (`28"`–`36"`), color/fabric/title search, availability (`In Stock Only` vs. `Show All (incl. Sold Out)`), and price sorting (`Featured`, `Low to High`, `High to Low`), plus per-card waist pill selection and `+ Add` quick-add.
- **Quick-View Garment Modal** — Full garment specifications, 5-column waist selector with unavailable sizes struck through, quantity stepper (`1`–`8`), sold-out state handling, body scroll lock, and `Escape` / backdrop dismissal.
- **Slide-Over Shopping Bag Drawer** — Pre-seeded initial bag item, line-item quantity steppers and removal, live INR (`₹`) subtotal, dynamic free-shipping threshold tracker (`₹1,999`), and `Proceed to Dispatch` confirmation state.
- **Before/After Comparison Slider** — Pointer-captured mouse/touch drag slider (`--p` CSS variable) with dynamic spec card fading and keyboard `ArrowLeft` / `ArrowRight` support.
- **Customer Ledger Modal & Colophon Footer** — Quick OTP sign-in form with instant confirmation message and structured 4-column footer.

## Tech Stack

- **Framework:** React 18 + TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS v3.4 (`tailwind.config.js` custom `newsprint`, `ink`, `ruleLine`, `rust` tokens + Google Fonts `Playfair Display`, `Cormorant Garamond`, `Inter`)

## Project Structure

```text
├── index.html                  # Document shell & Google Fonts
├── public/assets/              # Local hero and comparison slider imagery
├── reference/reference.html    # Original static HTML reference
├── tailwind.config.js          # Custom newsprint & terracotta design tokens
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css               # Tailwind directives + custom hero/overlay/slider CSS
    ├── data/garments.ts        # Catalog inventory (GARMENTS) & waist size constants
    ├── lib/format.ts           # INR formatting, default waist, badge & category helpers
    ├── context/StoreContext.tsx# Filter, bag, modal, drawer & keyboard state
    └── components/
        ├── Header.tsx
        ├── Hero.tsx
        ├── Catalog.tsx
        ├── GarmentCard.tsx
        ├── CompareSlider.tsx
        ├── OurStory.tsx
        ├── Footer.tsx
        ├── ProductModal.tsx
        ├── BagDrawer.tsx
        └── AccountModal.tsx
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
