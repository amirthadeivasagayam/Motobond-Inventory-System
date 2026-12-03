# Motobond Industries — Inventory Management System

Full-stack MERN roll-level tape inventory and conversion ledger application for **Motobond Industries**, featuring an unauthenticated shop-floor Employee Portal, an Admin Portal with analytics and roll controls, and a public B2B corporate landing site.

---

## Live Demo

- **Website:** https://motobond-inventory-system-three.vercel.app
- **Employee Portal:** https://motobond-inventory-system-three.vercel.app/employee
- **Admin Portal:** https://motobond-inventory-system-three.vercel.app/admin
- **API (Render):** https://motobond-inventory-system-9s92.onrender.com/api/health

> Note: No login is required. The API runs on Render's free tier, so the first request after inactivity can take up to a minute.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, React Router DOM 6, Recharts 3, Lucide React, React Helmet Async
- **Backend:** Node.js (ES Modules), Express 5, Mongoose 9, CORS, dotenv
- **Database:** MongoDB (`motobond_inventory`)
- **Testing:** Jest, Supertest, `mongodb-memory-server`

---

## Folder Structure

```text
Motobond-Inventory-System/
├── package.json                 # Root scripts (postinstall, dev, seed, reconcile, test, build)
├── README.md
├── AI_USAGE.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js           # /api proxy + optimizeDeps
│   ├── public/
│   │   ├── favicon.svg
│   │   └── robots.txt           # Disallows /admin and /employee
│   └── src/
│       ├── api.js               # Fetch wrapper using VITE_API_URL
│       ├── App.jsx              # Lazy-loaded routes + HelmetProvider + ErrorBoundary + ToastProvider
│       ├── design/tokens.css    # Navy/orange design system tokens (8px grid, AA contrast)
│       ├── components/          # Reusable UI primitives (Button, Input, Select, SearchSelect, Table, etc.)
│       ├── layout/              # EmployeeLayout (top nav) & AdminLayout (responsive sidebar)
│       └── pages/
│           ├── LandingPage.jsx  # Public corporate site + live category cards + enquiry form
│           ├── NotFoundPage.jsx # 404 route
│           ├── employee/        # InventoryPage, ReceiveStockPage, CutStockPage, HistoryPage
│           └── admin/           # Dashboard, ProductsPage, VendorsPage, VendorDetailPage, AlertsPage, RollsPage
└── server/
    ├── .env.example
    ├── index.js                 # Express app, fail-fast MONGODB_URI check, CORS, error handler
    ├── seed.js                  # Wipe-and-insert 5 vendors, 200 products, 580 rolls, 642 ledger rows
    ├── jest.config.js
    ├── middleware/errorHandler.js
    ├── models/                  # Product, Vendor, Roll, Transaction, Enquiry
    ├── routes/                  # stock, products, vendors, inventory, rolls, transactions, dashboard, enquiries
    ├── scripts/reconcile.js     # Ledger vs roll remainingLength verifier
    ├── tests/stock.test.js      # Jest + Supertest integration tests
    └── utils/                   # counter.js, escapeRegex.js, asyncHandler.js, AppError.js
```

---

## Data Model

- **Product:** `name`, `sku` (unique uppercase), `category`, `width` (mm), `thickness` (mm), `brand`, `standardRollLength` (m), `purchasePrice`, `sellingPrice`, `minStock` (m), `isActive`
- **Vendor:** `name`, `contactPerson`, `email`, `phone`, `address`
- **Roll:** `rollId` (unique e.g. `R-000001`), `product` ref, `vendor` ref, `originalLength`, `remainingLength`, `unitCost`, `status` (`available` | `damaged` | `empty`)
- **Transaction (immutable ledger):** `type` (`receipt` | `cut` | `adjustment` | `damage`), `product`, `roll`, `vendor`, `length`, `lengthBefore`, `lengthAfter`, `balanceAfter`, `performedBy`, `referenceNumber`, `portal`, `note`, `createdAt`
- **Enquiry:** `name`, `company`, `email`, `phone`, `message`

---

## Business Rules

1. **Sequential Roll IDs:** Atomic counter (`Counter` collection) assigns `R-000001`, `R-000002`, etc.
2. **Concurrency-Safe Cutting:** `POST /api/stock/cut` uses a single atomic `Roll.findOneAndUpdate` conditioned on `status: 'available'` and `remainingLength >= length`, preventing concurrent oversells.
3. **Auto-Depletion:** When `remainingLength` reaches `0`, roll `status` becomes `'empty'`.
4. **Damage Exclusion:** Damaged rolls keep their remaining length for audit traceability (`status: 'damaged'`), cannot be cut or length-adjusted, and are excluded from `/api/inventory` and `/api/dashboard` totals.
5. **Immutable Ledger & Zero-Drift Reconciliation:** Every receipt, cut, adjustment, and damage operation appends a `Transaction` row; ledger rows are never modified or deleted. For every roll:
   `originalLength + sum(adjustments) - sum(cuts) === remainingLength`.
6. **Soft Deactivation:** Products are activated/deactivated (`isActive`) rather than deleted.

---

## Setup & Running Locally

### 1. Environment Variables
Copy `.env.example` to `.env` in both `server/` and `client/`:

**`server/.env`**
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017
CLIENT_ORIGIN=http://localhost:5173
```
*(For MongoDB Atlas, set `MONGODB_URI` to your `mongodb+srv://...` connection string and ensure your current IP is whitelisted in Atlas Network Access. Mongoose connects to `dbName: 'motobond_inventory'`.)*

**`client/.env`**
```env
VITE_API_URL=
```

### 2. Install, Seed, Reconcile & Start
From the repository root:
```bash
npm install
npm run seed
npm run reconcile
npm run dev
```

### 3. Application URLs (Local Dev)
- **Landing Site:** `http://localhost:5173/`
- **Employee Portal:** `http://localhost:5173/employee`
- **Admin Portal:** `http://localhost:5173/admin`
- **Backend Health:** `http://localhost:5000/api/health` (or via Vite proxy `http://localhost:5173/api/health`)

---

## Tests & Reconciliation

Run the backend Jest + Supertest test suite (uses `mongodb-memory-server` automatically):
```bash
npm test
```

Run ledger reconciliation against the configured database:
```bash
npm run reconcile
```

Build and lint the frontend:
```bash
npm run build
npm run lint --prefix client
```

---

## API Reference

| Method & Path | Description |
|---|---|
| `GET /api/health` | Server health check |
| `GET /api/products/categories` | Active tape categories with SKU counts |
| `GET /api/products` | List products (`search`, `category`, `isActive`, `sortBy`, `sortOrder`, `page`, `limit`) |
| `POST /api/products` | Create product (`409` on duplicate SKU) |
| `PUT /api/products/:id` | Update or activate/deactivate product |
| `GET /api/vendors` | List vendors (`search`, `sortBy`, `sortOrder`, `page`, `limit`) |
| `POST /api/vendors` | Create vendor |
| `PUT /api/vendors/:id` | Update vendor |
| `GET /api/vendors/:id/purchases` | Vendor purchase receipts & spend totals |
| `GET /api/inventory` | Available roll count & total metres per active product |
| `GET /api/rolls` | List rolls (`?productId=`, `?status=`) |
| `GET /api/rolls/lookup/:rollId` | Look up roll by `rollId` + full ledger history |
| `POST /api/rolls/:id/damage` | Mark roll damaged (`reason` required) |
| `POST /api/rolls/:id/adjust` | Adjust roll length (`newLength >= 0`, `reason` required) |
| `POST /api/stock/receive` | Receive `N` rolls, save `unitCost`, log `receipt` rows |
| `POST /api/stock/cut` | Atomically deduct cut length, auto-mark `empty` at `0`, log `cut` row |
| `GET /api/transactions` | Paginated ledger (`type`, `product`, `vendor`, `rollId`, `startDate`, `endDate`) |
| `GET /api/dashboard` | KPIs, INR inventory value, severity-tagged low-stock list, 10 recent movements |
| `GET /api/dashboard/trends` | 30-day daily receipt and cut metres |
| `POST /api/enquiries` | Public contact enquiry endpoint (honeypot + IP rate limit) |

---

## Deployment (Atlas + Render + Vercel)

1. **Database (MongoDB Atlas):** Create an M0/dedicated cluster, create a DB user, whitelist Render's outbound IPs (or `0.0.0.0/0` with strong credentials), and copy the `mongodb+srv://` URI.
2. **Backend (Render):** Deploy a Node Web Service with root directory `server`, build command `npm install`, start command `npm start`. Set env vars `MONGODB_URI` and `CLIENT_ORIGIN=https://<your-vercel-domain>.vercel.app`.
3. **Frontend (Vercel):** Deploy from root directory `client` (framework Vite, build `npm run build`, output `dist`). Set env var `VITE_API_URL=https://<your-render-service>.onrender.com`, and configure SPA rewrites (`/(.*) -> /index.html`).

---

## Known Limitations

- **No Authentication (by design):** Per project specification, `/employee` and `/admin` portals are separated by entry point with no login flow and free-text operator names (`performedBy`).
- **Render Free Tier Cold Starts:** The hosted API spins down after inactivity, so the first request can take up to a minute to wake up.
- **Manual Browser & Responsive Verification:** The Lighthouse score and automated multi-viewport browser tests were not run; responsive views and flows were checked manually instead.
- **In-Memory Rate Limiter:** The enquiry rate limiter (`POST /api/enquiries`) stores IP hit windows in process memory and resets on server restart.
