# Info Shoppee

Info Shoppee is a React storefront and Express/MongoDB API for an IT and computer hardware retailer in Lucknow.

## Current frontend

- Customer storefront: homepage, searchable/category-filtered catalogue, product details and a persistent browser cart.
- Customer account: login, customer-only registration, protected checkout, saved delivery addresses, COD/Razorpay payment selection, order history and eligible COD cancellation.
- Admin workspace: dashboard, product and category management, inventory adjustments and movement history, order fulfilment, customer access, offers, store locations and CSV reports.
- Admin product images can be uploaded through the server-signed Cloudinary flow.

Checkout rechecks cart contents, price, offers and stock on the server. Razorpay checkout and Cloudinary uploads require their respective server credentials. Live payment-provider and production deployment checks remain environment-dependent.

## Run locally

1. Configure and start the API using [server/README.md](./server/README.md). MongoDB and the required server environment values must be available.
2. Copy `client/.env.example` to `client/.env`. Set `VITE_API_URL` to the API base URL if it differs from the default, and provide the public `VITE_RAZORPAY_KEY_ID` to enable online checkout.
3. From `client/`, install dependencies and start Vite:

   ```bash
   npm install
   npm run dev
   ```

   The Vite development server proxies `/api/*` to `http://localhost:5000`.

To browse the bundled sample catalogue without the API, set `VITE_USE_MOCK=true`. Checkout is disabled in sample mode. For real accounts, orders and admin tools, use `VITE_USE_MOCK=false`.

## Frontend checks

Run from `client/`:

```bash
npm test
npm run lint
npm run build
```

Public customer registration does not create administrator accounts. Provision an admin through the server seed command documented in [server/README.md](./server/README.md).
