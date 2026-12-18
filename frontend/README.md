# MARTIN CORTIS — Men, Women & Accessories

Full-stack editorial storefront and administration portal for **Martin Cortis**.

- **Frontend:** Vite, React 18, TypeScript, Tailwind CSS v3.4 (`frontend/`)
- **Backend API:** Node.js, Express 5, TypeScript, Prisma ORM, PostgreSQL (`mc-backend/`)

## Features

- **Editorial Storefront & Category Routing** — `/` (Hero video + live site visit/review metrics, Featured Ledger, Comparison Slider, Our Story, Customer Reviews), `/men`, `/women`, `/accessories`, `/track` (guest order tracking), `/privacy`, `/terms`, `/shipping-returns`.
- **Member Accounts & Authentication** — Email or `+91` mobile signup/login, 6-digit OTP login, Google & Facebook OAuth, self-service Forgot/Reset password (`/forgot-password`, `/reset-password`), saved addresses (add/edit/default/delete), and order history with cancellation and 7-day return requests.
- **Checkout & Razorpay Integration** — Server-calculated pricing, coupon validation, per-product or store-wide shipping thresholds, Razorpay UPI/Card checkout + webhook verification + automated refunds on cancellations/returns (with mock fallback in local dev when Razorpay keys are unset).
- **Live Customer & Guest Support Chat** — Floating storefront chat widget usable by both guests (signed token) and logged-in members, backed by the Admin Support inbox (`/admin/support`) with open/resolved workflow.
- **Admin Console (`/admin`)** — Product CRUD + Cloudinary/AWS S3/local image uploads, per-size inventory, order fulfillment & tracking updates, customer management, review moderation, coupons, live traffic analytics (`/admin/traffic`), audit log, and database JSON export.

## Local Development

### 1. Backend (`mc-backend`)

```bash
cd mc-backend
cp .env.example .env
# Set DATABASE_URL and any optional provider keys (Razorpay, OAuth, MSG91, Resend/SES, Cloudinary/S3)
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

### 2. Frontend (`frontend`)

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` and `/uploads` to `http://localhost:4000` by default. For production static builds, configure `VITE_API_BASE_URL`.

### Scripts

```bash
# Frontend
npm run build     # Type-check with tsc, Vite build, and static SPA entrypoints
npm run lint      # ESLint
npm run preview   # Preview production build

# Backend
npm run typecheck # TypeScript check
npm run build     # Compile dist/
npm test          # Vitest API integration suite (requires PostgreSQL)
```

## Deployment (Render / Vercel / Netlify)

- **Render Blueprint:** Root [render.yaml](../render.yaml) configures PostgreSQL (`martin-cortis-db`), the Node API (`martin-cortis-api`), and the static site (`martin-cortis`) with `/* -> /index.html` SPA rewrite.
- **Vercel / Netlify:** Included in `vercel.json` and `public/_redirects`.
