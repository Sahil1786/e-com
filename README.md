# Ecommerce API

Express API for a MongoDB/Prisma ecommerce backend with customer accounts, cart and direct checkout, COD orders, inventory, coupons, GST totals, and invoice PDFs. Backend source, routes, Prisma schema, and tests are organized in `backend/`. Razorpay and Shiprocket are optional integrations and are disabled by default.

## Requirements

- Node.js 20 or newer
- MongoDB replica set (MongoDB Atlas is supported; Prisma transactions require a replica set)
- Razorpay account only if you want to enable prepaid checkout and online refunds
- Shiprocket account and a configured pickup location only if you want to enable its shipping estimates, fulfillment, and tracking

## Setup

1. If `.env` does not already exist, copy `backend/.env.example` to the project-root `.env` and set the required values. Keep your existing `.env` rather than overwriting it. Never commit `.env`.
2. Install dependencies with `npm install`. The `postinstall` script generates Prisma Client from `backend/prisma/schema.prisma`, including in clean deployment builds.
3. After changing the Prisma schema, regenerate Prisma Client with `npm run prisma:generate`.
4. Review the schema and apply it to the intended database with `npm run db:push`.
5. Check the `.env` database connection with `npm run db:check`.
6. Seed the administrator and default coupons with `npm run seed`.
7. Start the API with `npm start`; use `npm run dev` for local development.

`npm run db:push` changes the database schema. Review the target database and back up production data before applying it. Prisma's MongoDB connector uses `db push`; it does not use Prisma Migrate.

## React storefront

Naju's Magic Shop storefront and administrator workspace live in `frontend/` and use React, Vite, and Tailwind CSS. The storefront loads the live product catalog from the backend, supports search and category filters, signs customers in with the existing OTP API, syncs the authenticated cart, and places COD cart or direct-buy orders. `/admin` provides an OTP-protected dashboard for orders, products, stock, invoices, and recent activity.

Admins can assign several comma-separated categories to a product and add an optional HTTP(S) product link, which appears on the storefront product card and detail view. Stock count adjustments are recorded as incoming or outgoing inventory movements; removing a product hides it from the storefront while preserving its stock and movement history. Store settings let admins upload a JPEG, PNG, WEBP, or GIF brand logo (up to 5 MB) to Cloudinary. Coupons can be marked **One use per customer**; redeemed offers disappear from that customer's checkout list and cannot be applied or redeemed again by that account.

The storefront has an original animated arcane loading screen and a persistent dark/light theme switch. Product pages include the full description and a gallery of up to seven photos. Customers can save multiple delivery addresses, choose one at checkout, and manage the default address in their account menu. Invoices preserve the address used for that specific order. A serial order number (`MM-000001` and onward) is assigned on the server and is separate from the internal database ID. The seed command creates `NEW10` (₹10 off merchandise before GST) and `NEW20` (20% off the GST-inclusive product price, with GST recalculated on the discounted value). Shipping is calculated after discounts from the resulting taxable merchandise value; orders below ₹999 pay the configurable shipping fee (default ₹99), while orders at ₹999 or more ship free. COD orders also pay a configurable handling fee (default ₹100); online Razorpay orders do not.

1. Start the backend from the project root with `npm start`.
2. In a second terminal, run `cd frontend`, `npm install`, then `npm run admin` to start Vite and open `/admin` (or run `npm run admin` from the project root). Vite checks the local backend at the project-root `PORT` (default `3000`) and uses it when healthy; otherwise it falls back to `https://e-com-rvs2.onrender.com`.
3. Open the `Admin sign-in` URL printed by Vite. It ends in `/admin`; the storefront URL is also shown in the terminal. The Vite dev server reads `PORT` from the project-root `.env` and proxies `/v1` and `/health` to that backend port.
4. To use a local backend on a different host or port, create `frontend/.env.local` and set `VITE_BACKEND_ORIGIN=http://localhost:YOUR_PORT`. For a deployed frontend with a different backend, update `frontend/vercel.json` or set `VITE_API_BASE_URL` to your `/v1` API URL and configure backend CORS/cookie settings appropriately.

Open the printed `/admin` URL to sign in as the administrator using the configured admin mobile and OTP. Admin access is checked by the backend role; customer accounts cannot use the workspace. The dashboard includes date-filtered collection totals and CSV export, and the Analytics page charts cash/card/UPI/bank collections, refunds, cancellations, and a searchable transaction timeline linked to order IDs. The inventory workspace records opening stock, received stock, order reservations, manual adjustments, and cancellation returns with their references and stock balances. Admins can cancel eligible whole orders; paid Razorpay orders request a full refund. Mark a delivered COD order's cash as collected to include it in date-wise cash reports. Add products there before using the public storefront; catalog data comes from MongoDB rather than demo data. Upload up to seven product images in the admin editor; image/video uploads require Cloudinary credentials. When MSG91 is not configured in development, the backend uses its documented local OTP fallback (`123456`). COD remains available without payment-provider credentials. The checkout UI only enables cards/UPI when Razorpay is enabled and its credentials are configured. After schema changes, run `npm run prisma:generate`, back up and apply `npm run db:push`, then restart or redeploy the backend so new routes are available.

The administrator account must be seeded with a valid Indian `MAIN_ADMIN_MOBILE` because admin sign-in is OTP-based. If the account or database is not ready, run `npm run db:check`, verify `MAIN_ADMIN_MOBILE` in the ignored root `.env`, then run `npm run seed`; the seed command does not print or expose credentials.

The root `.env` currently sets `PORT=3000`, which is the Express API server. Vite serves the browser app on port `5173` (or `5174` if `5173` is already occupied) and proxies API requests to port `3000`.

The admin workspace's customer directory is paginated (50 accounts per page), and its overview reports collections, refunds, GST, order pipeline, low stock, and top-selling products. Both customer and admin sessions use an HttpOnly cookie and a seven-day JWT expiry; signing out clears the cookie, and an expired session returns to OTP sign-in. See [ADMIN-WORKFLOW.svg](./ADMIN-WORKFLOW.svg) for the sign-in and workspace flow.

Attractive HTML and plain-text transactional emails branded as **Naju's Magic Shop** are sent for account creation, payment pending/confirmed, order confirmation, cancellation/refund, shipment, and delivery when a customer has an email address. Saving a changed customer email sends a confirmation and reports whether it was sent. Configure `EMAIL_USER` and `EMAIL_PASS` in the ignored project-root `.env` using a Gmail app password (never your normal Gmail password); SMTP defaults to `smtp.gmail.com:465` and can be overridden with `SMTP_HOST`, `SMTP_PORT`, and `SMTP_SECURE`. Email delivery failures and missing customer addresses are logged and do not roll back paid/confirmed orders.

## Environment

See `backend/.env.example` for the variable list. `DATABASE_URL` and a strong `JWT_SECRET` (at least 32 characters) are required to start. Generate a development secret with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` and put the output in your ignored root `.env` file. Do not put real secrets in `backend/.env.example` or commit them. Keep `ENABLE_RAZORPAY=false` and `ENABLE_SHIPROCKET=false` until you have their credentials. Configure the admin's email/mobile and `MAIN_ADMIN_PASSWORD` before seeding. The admin password is hashed during seeding; admin login still requires OTP.

`SHIPPING_CHARGE_PAISE` is the initial shipping fee for orders with post-coupon merchandise value below ₹999 (before GST). It defaults to `9900` (₹99); `COD_CHARGE_PAISE` defaults to `10000` (₹100). Both values are stored in paise and can be changed in the admin dashboard under **Delivery & COD fees**. Orders at or above ₹999 ship free.

Set `ALLOWED_ORIGINS` to a comma-separated list of exact frontend origins in production. Do not rely on local development origins for deployment.
Set `TRUST_PROXY` to the exact number of trusted reverse-proxy hops when deployed behind a proxy; do not enable blanket proxy trust. The built-in rate limiter uses in-memory storage and must be replaced with a shared store when running multiple API instances.

## API routes and what they do

Run `npm run routes` to print each API route's method, path, access requirement, current enabled/disabled state, and purpose in the terminal.

All API routes start with `/v1`. `GET` reads data, `POST` creates or performs an action, `PUT` updates a resource, `PATCH` changes part of a resource, and `DELETE` removes a resource. Send the customer/admin JWT in the `Authorization: Bearer TOKEN` header for protected routes. The login endpoints also set an HTTP-only cookie.

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Confirms the server is running. |
| GET | `/` | Public | Shows the API welcome message. |
| POST | `/v1/auth/register` | Public + OTP | Creates a customer account. |
| POST | `/v1/auth/send-otp` | Public | Sends a login or registration OTP. |
| POST | `/v1/auth/verify-otp` | Public + OTP | Verifies OTP and signs the customer in. |
| POST | `/v1/auth/login` | Public + OTP | Signs in with email/mobile; completes with OTP. |
| POST | `/v1/auth/logout` | Public | Clears the login cookie. |
| GET | `/v1/auth/me` | Customer token | Returns the signed-in user's profile. |
| GET | `/v1/storefront/config` | Public | Reports available checkout methods and configured shipping charge; never returns provider secrets. |
| POST | `/v1/admin/register`, `/v1/admin/send-otp`, `/v1/admin/verify-otp`, `/v1/admin/login`, `/v1/admin/logout` | Public + OTP | Compatibility aliases for the same authentication handlers under `/v1/auth`; these paths do not grant admin access. |
| GET | `/v1/admin/me` | Authenticated user | Returns the signed-in user's profile through the compatibility alias. |
| GET | `/v1/user/products` | Public | Lists active products and stock availability. |
| GET | `/v1/user/products/:id` | Public | Gets one product. |
| GET/POST/PUT/DELETE/PATCH | `/v1/user/addresses` and `/v1/user/addresses/:id` | Customer token | Lists, adds, edits, deletes, or sets the default saved delivery address. |
| PUT | `/v1/user/profile/email` | Customer token | Updates the optional customer email used for transactional notifications. |
| GET | `/v1/admin/products`, `/v1/admin/products/:id` | Public | Compatibility aliases for the same public product handlers. |
| POST | `/v1/user/cart` | Customer token | Adds a product/quantity to the cart. |
| GET | `/v1/user/cart` | Customer token | Reads the cart and calculates totals. |
| PATCH | `/v1/user/cart/:productId` | Customer token | Sets an item's quantity, checking current product stock. |
| DELETE | `/v1/user/cart/:productId` | Customer token | Removes a product from the cart. |
| POST | `/v1/user/coupons/preview` | Customer token | Previews a coupon against the cart or a direct-buy item, including shipping and updated totals. |
| POST | `/v1/user/orders/cod` | Customer token | Places a cart or direct-buy COD order, reserves stock, assigns the next serial order number, and creates the invoice number. |
| POST | `/v1/user/orders/:orderId/cancel` | Customer token | Cancels an eligible order and restores reserved stock. COD is not charged online; prepaid refunds need Razorpay enabled. |
| GET | `/v1/user/orders/my` | Customer token | Lists the customer's orders. |
| GET | `/v1/user/orders/:id/invoice` | Customer token / Admin | Downloads an invoice after order confirmation. |
| POST | `/v1/user/shipping/estimate` | Customer token | Calculates cart shipping using the post-discount merchandise value before GST and the current store fee (default ₹99 below ₹999; free at or above ₹999). |
| POST | `/v1/user/checkout/create-order` | Customer token; Razorpay enabled | Creates an online payment order. Not mounted by default. |
| POST | `/v1/user/checkout/verify-payment` | Customer token; Razorpay enabled | Verifies online payment before confirming the order. Not mounted by default. |
| POST | `/v1/webhooks/razorpay` | Razorpay signature; enabled only | Processes captured-payment notifications. Not mounted by default. |
| GET | `/v1/admin/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD` | Admin token | Reads date-filtered collected online/COD totals, order pipeline, and low-stock summaries (dates are India-local; defaults to the last 30 days). |
| GET | `/v1/admin/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD&page=1&search=` | Admin token | Reads date-filtered payment, COD collection, refund, and cancellation events with method totals, daily chart data, and an order-linked timeline. |
| GET | `/v1/admin/orders` | Admin token | Lists paginated orders; accepts `?status=` and searchable `?search=` filters for order, customer, product, or payment reference. |
| POST | `/v1/admin/orders/:id/cancel` | Admin token | Cancels an eligible whole order, restores reserved inventory, and requests a full refund for paid Razorpay orders. |
| PATCH | `/v1/admin/orders/:id/status` | Admin token | Moves an order through processing, shipped, or delivered; shipping accepts a courier name, tracking ID, and HTTP(S) tracking URL. Each change is recorded and shown in the customer's order page. |
| PATCH | `/v1/admin/orders/:id/collection` | Admin token | Records cash received for a delivered COD order, for accurate date-wise reports. |
| POST | `/v1/admin/orders/:id/refund` | Admin token; Razorpay enabled | Issues an online refund. Not mounted by default. |
| PATCH | `/v1/admin/products/:id/stock` | Admin token | Adjusts available inventory and records the movement in the stock audit log. |
| POST | `/v1/admin/products/:id/restock` | Admin token | Records stock received with an optional supplier/receipt reference and note. |
| GET | `/v1/admin/inventory/movements` | Admin token | Lists paginated incoming/outgoing inventory history; accepts `?search=` for product, order, or reference. |
| POST | `/v1/admin/products` | Admin token | Creates a product; accepts up to seven gallery images (Cloudinary required). |
| PUT | `/v1/admin/products/:id` | Admin token | Updates product details and manages up to seven gallery images. |
| DELETE | `/v1/admin/products/:id` | Admin token | Soft-deletes a product. |
| GET/POST/PUT | `/v1/admin/coupons` and `/v1/admin/coupons/:id` | Admin token | Lists, creates, or updates coupons. |
| GET | `/v1/user/coupons/available` | Customer token | Lists active, visible coupons for checkout. Hidden active coupons remain redeemable by code. |
| GET/PUT | `/v1/admin/store-settings` | Admin token | Reads or updates shipping and COD charges. |
| POST | `/v1/admin/orders/:orderId/ship` | Admin token; Shiprocket enabled | Creates a courier shipment. Not mounted by default. |
| GET | `/v1/user/orders/:orderId/track` | Customer token; Shiprocket enabled | Reads live courier tracking. Not mounted by default. |
| GET | `/v1/admin/orders/:orderId/track` | Admin token; Shiprocket enabled | Reads live courier tracking. Not mounted by default. |
| POST | `/v1/webhooks/shiprocket` | Shiprocket token; enabled only | Receives courier tracking updates. Not mounted by default. |

### Current checkout flow

![COD checkout flow diagram](./COD-CHECKOUT-FLOW.svg)

1. Sign in, add products with `POST /v1/user/cart` (or choose direct checkout when placing the COD order).
2. Call `POST /v1/user/shipping/estimate` to calculate shipping. The ₹50 fee applies when post-coupon merchandise value is below ₹999 before GST; otherwise shipping is free.
3. Call `POST /v1/user/orders/cod` with either `{ "mode": "CART", "shippingAddress": { ... } }` or `{ "mode": "DIRECT", "productId": "...", "quantity": 1, "shippingAddress": { ... } }`. The address needs `recipientName`, `phone`, `addressLine`, `city`, `state`, and `pincode`; `couponCode` is optional.
4. The server calculates the totals, confirms the COD order, reserves stock, removes purchased cart items, and creates the invoice number. The customer pays the courier on delivery.
5. The admin uses the orders list to mark shipment/delivery, and can enter the courier name, tracking ID, and tracking URL without Shiprocket. Those details appear in the customer's order page. After delivering a COD order, record the cash collection so it appears in the date-wise report.

All totals and shipping fees are calculated by the server. Stock is restored when an eligible COD order is cancelled. Never mark a browser-reported online payment as paid without payment-provider verification.

### Enable integrations later

- Razorpay: set `ENABLE_RAZORPAY=true` and configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` from the Razorpay dashboard (use test keys for testing). Add a Razorpay webhook pointing to `https://YOUR_API_HOST/v1/webhooks/razorpay`, subscribe to `payment.captured`, and put that webhook's secret in `RAZORPAY_WEBHOOK_SECRET`. Checkout opens Razorpay's card/UPI payment UI; the server verifies the checkout signature and fetches the captured payment before confirming the order, while the signed webhook provides server-to-server confirmation. Never send provider secrets in chat or commit them. Online checkout, webhook, and admin refund routes then become available.
- Shiprocket: set `ENABLE_SHIPROCKET=true` and configure its email/password, warehouse pincode, and webhook token. Shipping estimates then come from Shiprocket; shipment creation, tracking, and webhook routes become available.
- Restart the server after changing `.env`. In production, the enabled provider's required credentials are validated at startup.

## Important operational notes

- Keep Razorpay, Shiprocket, MSG91, Cloudinary, database, and JWT credentials in a secret manager or ignored local environment file.
- If secrets were ever committed, rotate them; removing `.env` from the current revision does not erase Git history.
- Configure Razorpay to capture successful checkout payments. The API validates the payment's captured status.
- Shiprocket `RETURNING`/`RETURNED` statuses require operator review; this API does not automatically refund returned parcels.
- GST rates, invoice presentation, seller registration details, and shipping-tax treatment need review by an Indian tax professional before production.
- Configure a production process manager/reverse proxy, TLS, backups, monitoring, rate limits, and a durable reconciliation process for captured payments, refunds, and orders left in `SHIPMENT_REVIEW`.

## Tests

Run unit tests with `npm test`. Validate/generate the Prisma client with `npm run prisma:validate` and `npm run prisma:generate`.
