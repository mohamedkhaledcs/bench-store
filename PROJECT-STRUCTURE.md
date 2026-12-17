# Project structure

A guide to the repository, written so someone who did not build it can find their way around. Every file is listed with what it does, who uses it, and what breaks if it is removed.

## At a glance

- The whole app is a single page React app in TypeScript, built with Vite, routed with React Router.
- There is no backend. Every read and write goes through `src/api.ts`, which talks to localStorage today and is shaped so Supabase can take its place without the pages changing.
- Styling is Tailwind. The palette and the font are defined in `tailwind.config.js` as CSS variables, so the dark pass and the light pass share one set of classes.
- State lives in four small contexts: `auth`, `cart`, `saved`, plus the language and theme provider, all mounted in `main.tsx`.

## Tree

```
app/
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tailwind.config.js
├─ postcss.config.js
├─ tsconfig.json / tsconfig.app.json / tsconfig.node.json
├─ .oxlintrc.json
├─ README.md
├─ PROJECT-STRUCTURE.md
├─ public/
│  ├─ favicon.svg
│  ├─ icons.svg            (unused)
│  └─ img/                 (product photos, webp)
└─ src/
   ├─ main.tsx
   ├─ App.tsx
   ├─ Layout.tsx
   ├─ api.ts
   ├─ types.ts
   ├─ auth.tsx
   ├─ cart.tsx
   ├─ saved.tsx
   ├─ i18n.tsx
   ├─ theme.ts
   ├─ motion.tsx
   ├─ ui.tsx
   ├─ index.css
   ├─ products.json
   ├─ cats.json
   └─ pages/
      ├─ Home.tsx
      ├─ Shop.tsx
      ├─ Product.tsx
      ├─ Cart.tsx
      ├─ Checkout.tsx
      ├─ Order.tsx
      ├─ Auth.tsx
      ├─ Wishlist.tsx
      ├─ Compare.tsx
      ├─ Account.tsx
      ├─ Admin.tsx
      └─ Static.tsx
```

## Root files

| File | What it does | If it is removed |
| --- | --- | --- |
| `index.html` | Vite entry, holds `<div id="root">` and the default page title | the app does not build |
| `package.json` | dependencies and the scripts `dev`, `build`, `preview`, `lint` | nothing can be installed or run |
| `vite.config.ts` | Vite config, including the React plugin | JSX is not transformed, the build fails |
| `tailwind.config.js` | content paths, the palette (`paper`, `tile`, `card`, `ink`, `mute`, `line`, `accent`, `ok`) as CSS variables, and the Inter font stack | every colour and font falls back, the design collapses to unstyled markup |
| `postcss.config.js` | enables Tailwind and autoprefixer | no CSS is generated |
| `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` | TypeScript settings for the app and the build | `tsc -b` fails, and the build with it |
| `.oxlintrc.json` | lint rules | `npm run lint` runs with defaults |
| `README.md` | what the project is, how to run it, and the honest line between real and demo | nothing technical breaks, the repo just has no introduction |
| `PROJECT-STRUCTURE.md` | this file | no technical impact |

## Core files in `src/`

### `main.tsx`
Mounts the app and wraps `App` in four layers, in this order: `BrowserRouter`, `I18nProvider`, `AuthProvider`, `CartProvider`, `SavedProvider`. Also calls `applyStoredTheme()` before the first render so a stored dark preference applies without a flash.
**If removed:** nothing renders.
**If the order changes:** any component that calls `useAuth`, `useCart`, `useSaved` or `useI18n` outside its provider throws and the screen goes blank.

### `App.tsx`
All routes in one place. A new page has to be registered here or its URL falls through to the 404.
**If removed:** no pages.

### `Layout.tsx`
The frame: the top bar (logo, nav, search box, wishlist count, language toggle, account link, cart button), the cart drawer, and the footer (Shop, Help and Account columns, the copyright line, and "Built by Mohamed Khaled" with GitHub, LinkedIn and Instagram icons).
- The internal `SearchBox` uses `searchSync` and `countMatches` from `api.ts`, shows a dropdown of matching products, and sends Enter to `/shop?q=...`.
- `CartDrawer` reads from `useCart` and uses `productSync` for each line's photo and price.
- `LangToggle` switches between English and Arabic.
**If removed:** every page opens without header, footer or cart drawer, and search disappears from the whole site.

### `api.ts` (the data layer)
The only file that touches storage. Every function is async and returns plain data.
- Products: `listProducts`, `getProduct`, `productSync`, `listCategories`, `listBrands`, `featured`, `allProductsSync`.
- Search: `searchSync`, `countMatches`, `matches`.
- Admin: `createProduct`, `updateProduct`, `deleteProduct`, `resetCatalogue`, `slugify`.
- Accounts: `signUp`, `signIn`, `signOut`, `currentUser`, `resetPassword`, `ensureSeedAdmin`, and the `ADMIN_EMAIL` / `ADMIN_PASSWORD` constants.
- Orders: `placeOrder`, `getOrder`, `ordersFor`.
- Contact: `sendMessage`.
- Constants: `FREE_DELIVERY_FROM`, `shippingFor`, `latency`.
**If removed:** the whole project breaks, every page imports from it.
**Important:** the Supabase migration happens here and nowhere else.

### `types.ts`
`Product`, `Variant`, `CartLine`, `Order`, `Query`, `User`, `ProductInput`.
**If removed:** TypeScript errors in every file that imports it, and the build fails.

### `auth.tsx`
`AuthProvider` and `useAuth`. Holds the signed-in user, seeds from `currentUser` on load, and exposes `signIn`, `signUp`, `signOut`.
**If removed:** the sign in, sign up, account and admin pages fail, and the header cannot show who is signed in.

### `cart.tsx`
`CartProvider` and `useCart`, plus `egp` for price formatting (language aware, through `formatEGP`). Manages the cart lines (product, variant, quantity), the drawer open state, the subtotal, and the 1 to 9 quantity limit. Persists to `localStorage` under `bench-cart`.
**If removed:** no cart and no checkout, and the product, cart and checkout pages fail.

### `saved.tsx`
`SavedProvider` and `useSaved` for the wishlist and the comparison. `COMPARE_LIMIT = 3`, so adding a fourth drops the oldest. Persists under `bench-wishlist` and `bench-compare`.
**If removed:** the heart and compare buttons fail and the wishlist and compare pages stay empty.

### `i18n.tsx`
`I18nProvider`, `useI18n`, `formatEGP`, and the Arabic dictionary. The dictionary is keyed by the English string, so a missing translation falls back to English instead of printing a key. Sets `document.documentElement.lang` and `dir` on every change, and persists the choice under `bench-lang`. English is the default.
**If removed:** no toggle, no RTL, and every `t()` call fails to compile.

### `theme.ts`
`applyStoredTheme()` reads `bench-theme` and puts `data-theme="dark"` on `<html>`. Nothing turns dark without that preference, which is why the dark pass can exist without changing the live design.
**If removed:** the stored preference is ignored and the site always renders light.

### `motion.tsx`
`Reveal`, which fades and lifts a section once as it scrolls into view using `IntersectionObserver`, and `useTitle`, which sets the tab title per page.
**If removed:** no scroll animation and static tab titles. Nothing breaks.

### `ui.tsx`
Shared display components: `ProductCard` (photo, hover on the second photo, price, sold out badge, save and compare buttons), `WishButton`, `CompareButton`, `HeartIcon`, `CompareIcon`, `Price`, `CardSkeleton`, `Grid`.
**If removed:** every product grid in the site (home, shop, wishlist, related products) disappears, and so do the skeletons.

### `index.css`
Tailwind layers, the design tokens for light and dark, the project classes (`.btn`, `.btn-ghost`, `.input`, `.label`, `.skeleton`, `.clamp-2`), the focus ring, the social icon hover, the reveal and card lift animation, all inside a `prefers-reduced-motion` guard.
**If removed:** the build fails and there is no base styling.

### `products.json`
The catalogue: `id`, `slug`, `name`, `brand`, `category`, `price` in EGP, `blurb`, `specs`, `images`, `inStock`, `variants`, and `source` with the retailer and the original product URL.
**Used by:** it is the seed that `api.ts` reads the first time, after which localStorage is the source of truth.
**If removed:** a fresh browser sees an empty catalogue, and the build fails.

### `cats.json`
The categories as `[slug, label]`. The slug is the same value as each product's `category`.
**Used by:** the shop filter, the home tiles, the product breadcrumb, and the category select in the admin panel.
**If removed:** `listCategories` fails, so the shop filters and the category counts disappear and the admin panel cannot pick a category.

## Pages in `src/pages/`

| File | Page and route | What it does | If it is removed |
| --- | --- | --- | --- |
| `Home.tsx` | `/` | Hero, the delivery strip, one tile per category, staff picks | the home page becomes a 404 |
| `Shop.tsx` | `/shop` | product grid with category, brand, price band and stock filters, sorting, and a title that reads `q` when arriving from search | the shop page disappears and search has nowhere to land |
| `Product.tsx` | `/product/:slug` | gallery, variants, price, availability, specs, save and compare, related products | product pages become 404s |
| `Cart.tsx` | `/cart` | the full cart, plus the `Summary` block that checkout reuses | the cart disappears and checkout fails, because it imports `Summary` |
| `Checkout.tsx` | `/checkout`, `/payment` | two steps: delivery details then payment, with validation, shipping by governorate, and a plain note that the payment is a demo | there is no purchase path |
| `Order.tsx` | `/order/:id` | order confirmation | no confirmation page |
| `Auth.tsx` | `/signin`, `/signup`, `/forgot-password` | form only, one 420px column, with the demo note underneath | accounts stop working and the admin panel cannot be opened |
| `Wishlist.tsx` | `/wishlist` | saved products, with an empty state | the wishlist page disappears |
| `Compare.tsx` | `/compare` | up to three products side by side, a spec table on desktop and stacked cards on mobile | comparison disappears |
| `Account.tsx` | `/account` | profile, that account's orders, sign out, and the admin link for admins only | the user cannot see their orders |
| `Admin.tsx` | `/admin` | catalogue table, add, edit, delete, stock toggle, reset. Refuses anyone who is not signed in, and refuses a signed-in customer with a plain message, because only the `admin` role gets in | catalogue management disappears |
| `Static.tsx` | `/about`, `/contact`, `/faq`, `/shipping-returns`, and any unknown path | About, Contact with validation, FAQ accordion, shipping and returns, and the 404 page, each in both languages | those pages become 404s |

## Full route list

`/` · `/shop` · `/product/:slug` · `/cart` · `/checkout` · `/payment` · `/order/:id` · `/wishlist` · `/compare` · `/account` · `/admin` · `/about` · `/contact` · `/faq` · `/shipping-returns` · `/signin` · `/signup` · `/forgot-password` · `*` to the 404

## The localStorage layer

Everything here is written by `api.ts` or by the contexts. No page writes storage directly.

| Key | Written by | What it holds | If it is cleared |
| --- | --- | --- | --- |
| `bench-products-v2` | `api.ts` | the catalogue after any admin edit | falls back to `products.json` |
| `bench-accounts-v1` | `api.ts` | local accounts (name, email, password hash, role). One admin is seeded on first load | every account is lost, and the seeded admin comes back on the next load |
| `bench-session-v1` | `api.ts` | the signed-in user | the user is signed out |
| `bench-orders-v1` | `api.ts` | every order placed in this browser | the account page shows no orders |
| `bench-messages-v1` | `api.ts` | contact form messages | old messages are lost |
| `bench-cart` | `cart.tsx` | cart lines | the cart empties |
| `bench-wishlist` | `saved.tsx` | saved product ids | the wishlist empties |
| `bench-compare` | `saved.tsx` | compared product ids | the comparison empties |
| `bench-lang` | `i18n.tsx` | `en` or `ar` | the site returns to English |
| `bench-theme` | `theme.ts` (read only) | `dark` when set | the site returns to light |
| `bench-info` (sessionStorage) | `Checkout.tsx` | delivery details between the two checkout steps | the user is sent back to the delivery step |

All of it is per browser and per device. A different browser is an empty store.

## Static assets

| Path | What it is | Notes |
| --- | --- | --- |
| `public/img/*.webp` | product photos, 800x800, all on the same warm tile | named `slug-1.webp`, `slug-2.webp` and shown in that order. A missing file leaves an empty tile in the grid |
| `public/favicon.svg` | tab icon | cosmetic |
| `public/icons.svg` | an old icon sprite | **not referenced anywhere**, safe to delete |

## How the files connect

```
main.tsx
 ├─ I18nProvider (i18n.tsx)      language, direction, t(), formatEGP
 ├─ AuthProvider (auth.tsx)   -> api.ts (signIn, signUp, currentUser)
 ├─ CartProvider (cart.tsx)   -> api.ts (productSync, shippingFor)
 ├─ SavedProvider (saved.tsx)    wishlist and compare
 └─ App.tsx -> Layout.tsx -> ui.tsx, motion.tsx, api.ts
             └─ pages/* -> api.ts, ui.tsx, motion.tsx, cart.tsx, saved.tsx, auth.tsx, i18n.tsx
```

## Adding something new

1. A new page: create it in `src/pages`, register it in `App.tsx`, and call `useTitle` plus `useI18n` for its copy.
2. A new product or category: use `/admin`, or add it to `products.json` and `cats.json` and clear `bench-products-v2` so the seed is read again. A new category also needs its Arabic label in `i18n.tsx`.
3. A new data function: it belongs in `api.ts`, and components take it from there.
4. A new photo: it must sit on the same tile colour, the product alone, no box and no watermark, and the product-only shot has to be first.

## Two files that guard the catalogue

- `src/photo-ok.json` is the list of product ids whose photo passed the blank-tile check. `api.ts` filters the catalogue through it, so a product with a missing or empty photo cannot render anywhere.
- `scripts/check-photos.py` regenerates that list: it decodes every photo in `public/img`, measures how much of it differs from the cream tile, and writes the passing ids. Re-run it after adding or replacing photos.

## Arabic product copy

`src/specs-ar.ts` builds the Arabic product page from the product's own facts: the Arabic category name, the brand, and an Arabic spec table (section, brand, connection, type, colour, lighting, material, size) filled only where the catalogue says so. Brand and model names stay in Latin. The English page keeps the original English blurb and specs. Nothing is machine-translated.

## Admin is a demo boundary

`/admin` is reachable only by an account with the admin role (`benchadmin@gmail.com` / `benchTest123`), and that check runs in the browser. It is a demo boundary, not security: anyone with devtools can grant themselves the role. In a real build the same check belongs on the server, behind the Supabase row-level policies.
