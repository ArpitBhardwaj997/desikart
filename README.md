# DesiKart

An Indian e-commerce store built with plain **HTML5, CSS3 and vanilla JavaScript (ES modules)**. It is a front-end showcase project: prices in ₹, GST breakdown, coupons, PIN-based delivery estimates, UPI/COD checkout, English/हिन्दी and dark mode. All data currently lives in the browser, and the code is structured so a real backend can be plugged in later.

**Live demo:** https://arpitbhardwaj997.github.io/desikart/

> Status: front-end complete and demo-ready. Backend, real API keys, database and price comparison are planned (see [Roadmap](#roadmap)).

---

## Table of contents
1. [Features](#features) · 2. [Pages](#pages) · 3. [Screenshots](#screenshots) · 4. [Folder structure](#folder-structure) · 5. [Run locally](#run-locally) · 6. [Deploy to GitHub Pages](#deploy-to-github-pages) · 7. [Demo login, coupons and rules](#demo-login-coupons-and-business-rules) · 8. [Switch to a real backend](#switch-to-a-real-backend) · 9. [Security notes](#security-notes) · 10. [Known limitations](#known-limitations) · 11. [Roadmap](#roadmap) · 12. [Tech stack](#tech-stack)

## Features

**Indian shopping rules**
- Prices formatted with `Intl.NumberFormat("en-IN")` (for example ₹1,29,999), with MRP, selling price and "% off" on every product.
- GST shown as included in the price, with a breakdown by slab (0%, 5%, 12%, 18%) in the cart, checkout and order pages.
- Free delivery at ₹499 or more, otherwise ₹49, with a "Add ₹X more for free delivery" progress bar.
- Coupons: `WELCOME10`, `FESTIVE20`, `FREESHIP`.
- Delivery date estimate from a 6-digit PIN code (product page and cart).
- Checkout address with validation: mobile (10 digits, starts with 6-9), PIN (6 digits, not starting with 0), dropdown of all 28 states and 8 union territories.
- Payments (UI only, no real money): UPI (VPA validation), cards, net banking, wallets and Cash on Delivery (+₹40 fee).
- Festive sale banner with a countdown timer, and an English/हिन्दी toggle.

**Shopping flow**
- Search, category filter, price filter, sort and "Load more".
- Product page with image gallery, stock status, quantity, Add to cart, Buy now, wishlist and related products.
- Cart with quantity update (0 removes), stock limits, coupon and a cart that survives reloads.
- 3-step checkout (Address → Payment → Review), order confirmation, order history.
- Wishlist with Move to cart.

**Quality**
- Mobile-first, responsive, keyboard accessible, ARIA labels, light and dark mode.
- Toasts instead of `alert()`, loading skeletons, empty states and error states.
- All user text is escaped before going into `innerHTML` (XSS protection).
- Passwords are never stored as plain text (SHA-256 in mock mode only).
- Login required for checkout, orders and wishlist, with a safe "return to the page you came from" redirect.

## Pages

| Page | File | Login needed |
|---|---|---|
| Home, filters, sale countdown | `index.html` | No |
| Product details | `product.html?id=` | No |
| Cart | `cart.html` | No |
| Checkout (3 steps) | `checkout.html` | Yes |
| Order confirmation / detail | `order-success.html?id=` | Yes |
| My orders | `orders.html` | Yes |
| Wishlist | `wishlist.html` | Yes |
| Login, Register | `login.html`, `register.html` | No |
| About, Contact | `about.html`, `contact.html` | No |
| Privacy, Terms, Returns | `privacy-policy.html`, `terms.html`, `returns-policy.html` | No |
| Not found | `404.html` | No |

## Screenshots

Add your screenshots to `docs/screenshots/` and keep this section updated.

| Home | Product | Cart |
|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Product](docs/screenshots/product.png) | ![Cart](docs/screenshots/cart.png) |

| Checkout | Orders | Dark mode |
|---|---|---|
| ![Checkout](docs/screenshots/checkout.png) | ![Orders](docs/screenshots/orders.png) | ![Dark mode](docs/screenshots/dark.png) |

## Folder structure

```
desikart/
├── index.html  product.html  cart.html  checkout.html  order-success.html
├── orders.html  wishlist.html  login.html  register.html  contact.html
├── about.html  privacy-policy.html  terms.html  returns-policy.html  404.html
├── favicon.svg
├── README.md
├── css/
│   └── style.css            design tokens (CSS variables), light and dark themes
└── js/
    ├── config.js            API_BASE_URL, USE_MOCK, GST, shipping, COD fee, coupons, sale date
    ├── api.js               the ONLY file that talks to a server (or the mock database)
    ├── auth.js              token storage, route guard, safe redirect
    ├── pricing.js           all money maths: GST, coupon, shipping, COD fee, totals
    ├── delivery.js          PIN code delivery estimate
    ├── validators.js        mobile, PIN, email, UPI, password
    ├── utils.js             formatINR, escapeHTML, date helpers
    ├── i18n.js              English / हिन्दी strings
    ├── ui.js                navbar, footer, theme, toasts, skeletons, product card, form helpers
    ├── cart.js  wishlist.js
    ├── data/
    │   ├── products.data.js     mock catalogue
    │   └── states.js            28 states + 8 union territories
    └── pages/               one small script per page
        home.js  product-page.js  cart-page.js  checkout.js  order-success.js
        orders-page.js  wishlist-page.js  login.js  register.js  contact.js  static.js
```

## Run locally

Browsers block ES modules on `file://` pages, so do **not** double-click `index.html`. Use a local server:

- **VS Code:** install the *Live Server* extension, right-click `index.html`, choose *Open with Live Server*.
- **Python:** run `python -m http.server 8000` in the project folder and open `http://localhost:8000`.

Keep the `css/` and `js/` folders exactly as they are. Registration and login use the browser's Web Crypto feature, which works only on `https://` or `localhost`.

## Deploy to GitHub Pages

1. Put the contents of the `desikart` folder at the root of your repository (or in `/docs`).
2. In the repository go to *Settings → Pages* and choose the branch and folder.
3. Your site appears at `https://<username>.github.io/<repository>/`. All links are relative, so it works under that sub-path.

## Demo login, coupons and business rules

**Demo account:** `demo@desikart.in` / `Demo@123` (or register your own).

| Rule | Value |
|---|---|
| GST | Included in price. Slab per product: 0%, 5%, 12% or 18% |
| Shipping | Free at ₹499 or more (after coupon discount), otherwise ₹49 |
| COD fee | ₹40 |
| `WELCOME10` | 10% off, up to ₹200, minimum order ₹299 |
| `FESTIVE20` | 20% off, up to ₹1,000, minimum order ₹1,999 |
| `FREESHIP` | Free delivery on any order |
| Delivery estimate | Metro PIN prefixes 2 days, remote areas 8 days, others 5 days. Sundays skipped |

Change any of these in `js/config.js`.

## Switch to a real backend

Every page calls the `api` object in `js/api.js`. In mock mode it reads and writes `localStorage`; in real mode it calls your server. Pages do not change.

1. Build the endpoints below and return the same JSON shapes the mock returns (see the comments at the top of `api.js`).
2. Allow your site origin in CORS (for example `https://arpitbhardwaj997.github.io`).
3. In `js/config.js` set `USE_MOCK: false` and `API_BASE_URL` to your server (use HTTPS).
4. Test login, cart, checkout and orders.

`api.js` already sends `Authorization: Bearer <token>` and sends the user to the login page on a 401 response.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Create an account, return `{ token, user }` |
| POST | `/auth/login` | Log in, return `{ token, user }` |
| GET | `/products` | List with `search, category, minPrice, maxPrice, sort, page, limit` |
| GET | `/products/:id` | One product |
| GET, POST | `/cart` | Read cart, add item |
| PUT, DELETE | `/cart/:productId` | Set quantity (0 removes), remove item |
| GET, POST | `/wishlist` | Read, add |
| DELETE | `/wishlist/:productId` | Remove |
| POST, GET | `/orders` | Place an order, list my orders |
| GET | `/orders/:id` | One order |
| (to add) | `/users/me`, `/users/me/addresses`, `/coupons/validate`, `/contact` | Profile, saved addresses, server-side coupon check, contact form |

**Important:** the server must recalculate prices, coupons, GST, shipping and stock when an order is placed. Never trust totals sent by the browser. The mock backend already does this using the same `pricing.js` logic.

## Security notes

- Real password hashing (bcrypt or argon2) must happen on the server. The mock's SHA-256 exists only so no plain text is stored in the browser.
- **API keys and secrets never go in front-end code.** Anything in `js/` is public. Keep keys in server-side environment variables (a `.env` file that is listed in `.gitignore`) and call third-party APIs from your backend.
- For production, prefer `httpOnly`, `Secure` cookies over `localStorage` for the login token, and add rate limiting, input validation and HTTPS.
- Never store card numbers or CVV. Use a payment gateway's hosted checkout.

## Known limitations

- Demo data is saved per browser. Nothing is shared between devices, and the mock wishlist is per browser rather than per account.
- The catalogue has 14 products with generated placeholder images (28 planned).
- Payments, delivery and emails are simulated.
- Not built yet: order tracking timeline, profile with saved addresses, "save for later" in the cart.

## Roadmap

### Phase 1: Real backend and database
- **Stack suggestion:** Node.js + Express with PostgreSQL (or MongoDB), JWT auth, bcrypt, `.env` configuration. Any stack works if it follows the endpoint table above.
- **Tables:** `users`, `addresses`, `products`, `cart_items`, `wishlist_items`, `orders`, `order_items`, `coupons`, `contact_messages`.
- Server-side validation and total calculation, stock reservation, order status updates.
- Real image hosting, admin pages for products and orders.
- Payment gateway in test mode (for example Razorpay), plus email or SMS order notifications.

### Phase 2: Finish the shopper experience
- `track-order.html` with a timeline (Ordered → Packed → Shipped → Out for delivery → Delivered).
- `profile.html` with saved addresses, "save for later", reviews and ratings, 28+ products.
- Automated tests and a written manual test plan (40+ cases for PIN, mobile, GST, coupon, COD and free-shipping rules).

### Phase 3: Price comparison across platforms
Goal: on each product page, show what the same item costs on other big platforms (Amazon, Flipkart and others), with a link to buy.

**Architecture**

```
Browser (DesiKart)  →  DesiKart API  →  Price service ──► Amazon Creators API
                            │                          ├─► Flipkart Affiliate API
                            │                          └─► other official sources
                            ├─► Database: products, platform_listings, price_history
                            └─► ML service (Python): product matching + price forecasting
```

**Data sources: use official APIs, not scraping.** Scraping shopping sites usually breaks their terms of use and breaks often.
- **Amazon:** the Product Advertising API 5.0 is deprecated and replaced by the Creators API. Credentials come from an Amazon Associates account, and access rules (such as sales requirements) can change, so read the current Creators API documentation before you start.
- **Flipkart:** the Flipkart Affiliate API gives registered affiliates product feeds, keyword search and offers using an affiliate ID and token. Its documentation lists limits such as 20 calls per second per affiliate and feed links that expire after 10 hours. Check the current terms.
- **Other platforms:** many have no public price API. Options are affiliate or product-feed programmes, or a paid third-party price-data API. Whatever you choose, read its terms on caching, how long prices may be shown, and required attribution.
- Call all of these only from your backend, keep keys in environment variables, cache results, respect rate limits, and show "price as of <time>" in the UI.

**Separate ML project** (suggested repository: `desikart-price-ml`, Python, served to the backend as a small API):

1. **Product matching model** (is this Amazon or Flipkart listing the same product as ours?)
   - Baselines: exact brand + model match, then TF-IDF with cosine similarity.
   - Better models: text embeddings, or a classifier on features such as title similarity, brand match, matching numbers and units (43-inch, 5L, 100g) and price ratio.
   - Data: hand-label 500 to 1,000 pairs including hard negatives (similar products that are different). Split train, validation and test **by product**, not by pair, to avoid leakage.
   - Metrics: precision, recall, F1 and PR-AUC. Prefer high precision, because a wrong match misleads shoppers. Tune the threshold on the validation set and report errors by category.
2. **Price forecasting / "best time to buy"**
   - Collect a daily `price_history` for every matched listing.
   - Baselines: last price, moving average. Models: gradient boosting or classical time-series models, with sale-event features (Diwali, Republic Day).
   - Split by time (train on the past, test on the future). Metrics: MAE, RMSE, MAPE and directional accuracy (will the price drop in 7 days?). A model only counts if it beats the baselines.
3. **System metrics:** match coverage (% of products with at least two platform prices), price freshness, cache hit rate and API latency.
4. **Reproducibility:** fixed random seeds, versioned datasets, an experiment log and a short model card describing data, metrics and limits.

**UI additions:** a "Compare prices" panel on `product.html`, a price-history chart, a cheapest-platform badge and price-drop alerts.

### Phase 4: Production
- HTTPS and a custom domain, CI checks, monitoring, backups and a privacy policy that matches what is really collected.

## Tech stack

HTML5 · CSS3 (custom properties, grid, flexbox) · JavaScript ES modules · Web Crypto API · Intl API · localStorage (mock database) · Google Fonts (Mukta)

---

Made by [@arpitbhardwaj997](https://github.com/arpitbhardwaj997). Feedback and ideas are welcome through the Contact page or GitHub issues.