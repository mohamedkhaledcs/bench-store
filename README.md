# BENCH.

A desk-setup store built as a front-end portfolio project: 695 real products across 53 categories, priced in EGP, with search, wishlist, compare, cart, checkout, a local admin panel and local accounts. It is a single-page React app with no backend: every read and write goes through one `api.ts` file that talks to localStorage today and can talk to Supabase tomorrow.

## Stack

- Vite 8 + React 19 + TypeScript
- React Router 7
- Tailwind CSS 3.4
- Inter via `@fontsource-variable/inter`
- oxlint for linting

No UI kit, no state library: cart, wishlist, compare and auth are small React contexts.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc -b && vite build, output in dist/
npm run preview    # serves dist/ on http://localhost:4173
npm run lint       # oxlint
```

Node 20.19+ or 22.12+ (Vite 8 requirement).

## Project structure at a glance

```
app/
├─ index.html              # Vite entry, page title
├─ public/
│  ├─ img/                 # 884 product photos, 800x800 webp on one warm tile
│  └─ favicon.svg
└─ src/
   ├─ main.tsx             # providers: Router > Auth > Cart > Saved
   ├─ App.tsx              # all routes
   ├─ Layout.tsx           # header with search, nav, wishlist count, cart drawer, footer
   ├─ api.ts               # the only data layer (products, auth, orders, messages)
   ├─ types.ts             # Product, Order, User, Query, ProductInput
   ├─ auth.tsx             # AuthProvider + useAuth
   ├─ cart.tsx             # CartProvider + useCart + EGP formatting + delivery fees
   ├─ saved.tsx            # wishlist + compare state, persisted per browser
   ├─ motion.tsx           # Reveal (fade and rise in view) and useTitle
   ├─ ui.tsx               # ProductCard, wish and compare buttons, grid, skeletons
   ├─ index.css            # Tailwind layers, focus rings, motion, line clamp
   ├─ products.json        # 695 products, seeded into localStorage on first load
   ├─ cats.json            # 53 categories, slug and label
   └─ pages/               # Home, Shop, Product, Cart, Checkout, Order, Auth,
                           # Wishlist, Compare, Account, Admin, Static (About,
                           # Contact, FAQ, Shipping, 404)
```

`PROJECT-STRUCTURE.md` (Arabic) explains every file, where it is used and what breaks if it is removed.

## Demo

This is a portfolio build with no backend. Everything it stores, products, accounts, orders, reviews and messages, lives in the browser's localStorage for that one browser, and nothing is sent anywhere.

**The one admin login:**

| Email | Password |
| --- | --- |
| `benchadmin@gmail.com` | `benchTest123` |

Signing in with those two opens the admin panel at `/admin`. A fresh browser seeds that account on first load, so it works with an empty localStorage. Every account created through the sign-up form is a customer and is refused by the panel.

This is a demo account, not a real authentication system. Passwords are stored as SHA-256 hashes in localStorage and the admin role is a field on that local account, so anyone with devtools can change it. In a real build the same check belongs on the server, behind Supabase auth and row-level policies. Never reuse this password anywhere.

## What works today

- Shelves with fewer than two products are hidden from the category menus (the home grid, the shop filter list and the footer Shop links) so a single-product shelf never reads as padding. Nothing is deleted: those products still appear in All products, in search and on their own pages, and the category page still answers at `/shop?category=slug`. The threshold is `MIN_MENU_PRODUCTS` in `src/api.ts` and the filter is `listMenuCategories()`, so a shelf that grows back to two products reappears on its own.
- Catalogue of 695 products, 116 brands, 53 categories, real EGP retail prices taken from Egyptian stores (elbadrgroupeg.store, ikea.com/eg, avente.pro, markrydeneg.com, animespotme.com, compumarts.com, hankerz.com.eg, squadrig.com, samirandaly.com, posterizeeg.store, noon.com, jumia.com.eg, games2egypt.com, consucorner.com, goldenfurnitureeg.com, msc-egy.net). Each product keeps a `source` with the retailer and the original product URL.
- Shop with category, brand, max price and in-stock filters, sorting, and a search query param. Header search matches across name, brand, category and description and shows a live dropdown.
- Product pages with a photo gallery, variants with per-variant sold-out states, specs, related products, and save/compare actions.
- Cart drawer and cart page with quantity limits, free-delivery progress and delivery fees by governorate.
- Checkout in two steps with validation, then an order confirmation page with a BENCH order number.
- Wishlist and a compare table (up to three products, one row per spec).
- Local accounts: sign up, sign in, session that survives a reload, and an account page listing the orders placed while signed in.
- Admin panel at `/admin`, open only to an account with the `admin` role: list, add, edit, delete products, toggle stock, reset the catalogue to the seeded JSON. A fresh browser seeds one admin account, `benchadmin@gmail.com` with the password `benchTest123` (see Demo above). Every account created through the sign up form is a customer and is refused by the panel.
- About, Contact (validated form), FAQ, Shipping and returns, and a real 404 page.
- Quiet motion throughout (fade and rise on scroll, card lift, image crossfade, drawer transition) inside a `prefers-reduced-motion` guard.

## What is demo only

- **No backend.** Products, accounts, orders and contact messages live in localStorage under `bench-*` keys. They are per browser and per device: clearing site data resets the store, and nothing is shared between visitors.
- **Auth is not security.** Passwords are stored as SHA-256 hashes rather than plain text, but the check runs in the browser. The admin role is a field on the local account and the guard is a client-side check, so it is a demo boundary: anyone who edits localStorage can change a role. The real boundary is Supabase auth plus row level policies, where the role lives in the token and the database enforces it. The sign-in and payment screens say the demo part in plain text.
- **No payment provider.** The card form validates a number, an expiry and a CVC, then writes an order locally. Nothing is charged and no card data leaves the page.
- **No deployment.** The project builds to `dist/` and runs with `vite preview`; it is not hosted anywhere.
- **Product data is a snapshot.** Prices and stock were read from the retailers at build time. Images are retailer photos cropped onto one tile colour; a few products still have a single photo.

## Where Supabase plugs in

`src/api.ts` is the seam. Every component imports its data from there and nothing else touches storage.

- `listProducts`, `getProduct`, `listCategories`, `listBrands`, `featured` → `supabase.from('products')` / `'categories'` selects.
- `createProduct`, `updateProduct`, `deleteProduct` → inserts, updates and deletes on `products`.
- `signIn`, `signUp`, `signOut`, `currentUser` → `supabase.auth` methods.
- `placeOrder`, `getOrder`, `ordersFor` → an `orders` table, filtered by user.
- `sendMessage` → a `contact_messages` table.

The functions are already async and return plain objects, so replacing their bodies leaves the pages unchanged. `products.json` becomes the seed file for the first migration.

## Two things worth knowing

- **The "Most bought" row on the home page is a curated ordering, not real sales data.** There is no backend and therefore no orders to rank, so the row is a hand-picked list of the high-volume desk items (mats, entry mice, entry keyboards, headsets) in `bestsellers()` in `api.ts`. It is deliberately a different set from Staff picks so the two rows do not read as duplicates.
- **Every product photo passes a blank-tile check before it can render.** `scripts/check-photos.py` decodes each photo, measures how much of it differs from the cream tile, and writes the passing ids to `src/photo-ok.json`. `api.ts` filters the catalogue through that list at load, so a product with a blank photo cannot appear anywhere on the storefront. Re-run the script whenever photos change.
