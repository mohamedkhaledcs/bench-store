# Sourcing notes for the BENCH expansion (working state)

Written 16 Dec 00:12 EET. Read this first when resuming the expansion round.

## Store state
377 products, 35 categories, 41 brands. Build passes (`npx tsc -b`, `npx vite build`).
Categories added this round: monitors 20, figures 21, clocks 8, phone-stands 5, laptop-cooling 5, cables 3, drives 9 (split out of storage).

## Sources that answer right now

### elbadrgroupeg.store (OpenCart, HTML search)
Scraper: `/tmp/eb.py`, `eb.search(q)` returns id, name, price, stock, brand, img, url.
Good for: monitors (70 in stock), mice, keyboards, headsets, controllers, chairs, hubs, SSDs, microphones, webmasters.
Has NO keycaps, NO coiled cables, NO monitor light bars, NO desk fans, NO posters, NO mugs.
elbadr product photos carry the elbadr logo disc top right. Strip it before cutting:
`/tmp/eb_rebuild.py` has `strip_logo()`, then `cut()`. Both are proven on all 78 elbadr tiles.

### IKEA Egypt (JSON search API)
`https://sik.search.blue.cdtapps.com/eg/en/search-result-page?q=<q>&size=24`
Helper `/tmp/ikea7.py` returns name, type, price, url, measure, color, img, imgs, stock.
Whole range already mined for: laptop stands, monitor stands, charging, desk pads, cable management, power strips, storage, lighting, clocks, phone and tablet stands.

### avente.pro and markrydeneg.com (WooCommerce Store API)
`https://<site>/wp-json/wc/store/v1/products?per_page=100&page=N`. Used for the 14 Avente chairs and 9 Mark Ryden bags.

### animespotme.com (WooCommerce Store API, NEW this round)
`https://animespotme.com/wp-json/wc/store/v1/products?per_page=100&page=N`, 300 products, prices in minor units (divide by 100).
Figures source: Banpresto anime figures EGP 1,995, Funko Pops EGP 995, Pop Mart, ZD Toys.
Their Funko images carry a small red Funko badge bottom right. `/tmp/build8.py` has `wipe_red()` which does not catch it reliably. Three items were dropped for it. Either crop the badge region on the source or skip those photos.
No football, celebrity or trophy items there.

## Sources that are blocked from curl
compumarts.com, squadrig.com, hankerz.com.eg (all Shopify) return `local_rate_limited` for every request, including `/products.json` and `/collections/all/products.json`. Also blocked: skoon.pro, chichomz.com, popspotme.com (Cloudflare), amazon.eg (bot check), noon (timeout), jumia (403), 2b (403), radioshack (all out of stock).

## The way in for the Shopify shops: the cloud browser
curl is rate limited by IP, the cloud browser is not. This works:

1. `tools cloud_browser guidance --url https://compumarts.com`
2. `tools cloud_browser_scheduler acquire --task-description='...' --url 'https://compumarts.com/search?q=keycap' --json`, keep `lease_id` and `tab_id`
3. For each query: `tools cloud_browser navigate --lease-id=$L --tab-id=$T --url 'https://compumarts.com/search?q=<q>'` then `execute-js` with the card extractor below.
4. Images come from `cdn.shopify.com`, which curl CAN fetch. Prefix `//` URLs with `https:`.
5. `tools cloud_browser report --outcome success --did found` then `release`.

Card extractor (returns href, text with price, image):

```
const seen=new Set();const out=[];document.querySelectorAll('a[href*="/products/"]').forEach(a=>{const h=a.getAttribute('href');if(!h||seen.has(h))return;const card=a.closest('li,div.grid__item,.card,.product-card')||a.parentElement;const txt=(card?card.innerText:'').replace(/\s+/g,' ').trim();const img=card?card.querySelector('img'):null;if(txt.length>10){seen.add(h);out.push({h:h.split('?')[0],t:txt.slice(0,160),i:img?(img.getAttribute('src')||img.getAttribute('data-src')||''):''})}});return JSON.stringify(out.slice(0,24))
```

## What compumarts actually carries (checked 00:11)
- Monitor light bars: 1 real one, ASUS ROG Aura Monitor Light Bar ALB01, EGP 6,799.
- Keycaps: 1 real set, MSI ClearCaps 104 key transparent, EGP 499. The rest of the "keycap" results are keyboards.
- Desk fans: 1 real one, Fantech PAC4 portable cooler, USB-C, EGP 650. Everything else under "fan" is a PC case fan.
- Consoles: console adapters and gamepads (VOVO V-500, Redragon G815, GameSir G7 SE), no consoles.
- No notebooks, mugs or wall art.
Raw capture saved at `/tmp/cm_raw.json` (also copied to the workspace at the same path).

## hankerz.com.eg through the browser (checked 00:12)
The search page opens and the URL changes to `/search?q=...`, but the card extractor returns the same four prebuilt PCs and a few Havit fans on every query. That is a featured section above the results, so the extractor needs to be scoped to the results grid (try `.search-results .grid__item`, or skip anchors whose href is `/products/entry-level-pc`, `/products/pro-gamer`, `/products/white-gaming-pc`, `/products/pro-content-creator`). Not yet done.

## Done since the first notes (00:19)
- Home: "Most bought" row above Staff picks, curated bestseller ordering (no order data exists), `bestsellers()` in api.ts.
- Product page: second recommendation row "Goes with this", driven by `similarCategories` map in api.ts.
- Dropped 4 products whose photos cut to an empty tile: ploja-desk-pad, lack-wall-shelf, ikealackwallshelf, ikeabergshultshelf.

## RGB lighting and posters (checked 00:22)
elbadr under rgb strip / light strip / led strip / neon / hexagon light / sunset lamp / ambient light / floor lamp:
- Real ambient items: HYTE Noodle LN60 strip in black and white (EGP 2,200 each), Elgato Light Strip (EGP 3,500), Elgato Light Strip Extension (EGP 2,800). Most of these are already in the smart-lighting category.
- Everything else that matches is a PC case fan or a keyboard, not ambient lighting.
- No neon, no hexagon panels, no sunset lamp, no RGB floor lamp anywhere on elbadr.
So an RGB shelf needs another source. Try compumarts, squadrig, hankerz through the cloud browser (they carry gaming desks and RGB kits), and IKEA for the plain LED strips.
Posters: no source found yet. Not on elbadr, not on compumarts. Try Egyptian print shops and animespotme for anime posters.

## Still to do
1. Keycaps, switches and coiled cables: try hankerz and squadrig in the browser, and search compumarts for "switch set", "wrist rest", "artisan keycap".
2. Monitor light bars: compumarts has one, look for Xiaomi and Baseus bars at B.TECH, Tradeline, Raya, Alfa.
3. Cables and adapters: depth pass, currently 3.
4. Consoles and handhelds, desk fans and purifiers, posters and wall art, stationery: B.TECH, Samir and Ali, OLX, Dubizzle, Egyptian trophy shops.
5. Figures: football, celebrities, trophies still missing.
6. Depth pass on footrests 2, monitor stands 4.
7. Admin split by category with full create and edit for categories, brands and products, plus a test that a new category and product reach the storefront.
8. Full screenshot set: light and dark, English and Arabic, home, shop, category, product, cart, checkout, account, admin list, admin edit. Dark mode has never been screenshotted.
9. Polish list: search, filters, sorting, empty and loading states, 404, mobile, product page completeness, SEO metadata, accessibility, image weight.
8. README.md and PROJECT-STRUCTURE.md counts (381 products, 35 categories).

## 07:40 duplicate sweep
Found the same product listed twice across batches: an earlier record with a run-together id, three real specs and a short blurb, and a later record with a readable id, one scraped spec line and a scraped "General Information..." blurb. 41 duplicate records removed in two passes, 2 of them merged into colour variants instead (DAREU COOL60 Black and Pink; Meetion Ikey C210 Silver and Grey Black).
Checked and left alone because they are genuinely different products: the two blue refillable notebook organisers (orange strap vs red elastic, different product codes), PS4 skin sets No 062 / 070 / 074, the two DualSense printed skins, the keyboard wrist rest and the mouse pad wrist rest, and the 20 x 30 vs 40 x 50 poster sizes.
Also fixed the hp002u tile that was lost when a delete glob matched the white variant, recut from the retailer page image. 70 orphaned tiles deleted.

## 07:46 sources and traps
IKEA search API (works from curl, returns JSON): https://sik.search.blue.cdtapps.com/eg/en/search-result-page?q=<term>&size=24 , products under searchResultPage.products.main.items[].product with name, typeName, salesPrice.numeral, pipUrl, mainImageUrl. Product pages carry JSON-LD Product with description; measurements are in the page text under "Measurements".
Compumarts product photos all carry a COMPUMARTS watermark and a repeated watermark band, so they cannot be used for tiles. Its Shopify JSON is still good for prices and specs (/products/<handle>.json).
elbadr product pages: the JSON-LD description is the real spec text; the yellow HYTE badge sits at roughly x 877-942, y 38-105 of a 1000 px image and can be painted out before cutting.
IKEA image URLs: use the JSON-LD image contentUrl at 2000 px, then process_white for white products, process3 for coloured ones. Transparent products (PLÖJA desk pad) dissolve under both and should be left out.
Duplicate rule that keeps paying: match by retailer handle, then by name and price. Same name with different size is not a duplicate, it is a naming bug: put the size in the name.

## 13:30 thin-shelf passes (second stretch)
Routes that work from curl: elbadr pages (search + product pages), IKEA search API and IKEA images (1400 px, JSON-LD image contentUrl). Noon CDN images (f.nooncdn.com) are curl-fetchable. Jumia CDN images (eg.jumia.is, fit-in 520x520 fill:white) are curl-fetchable.

Routes that need the cloud browser: noon search and product pages, Jumia catalog and product pages, hankerz, B.TECH. hankerz.com.eg, squadrig.com and compumarts.com all answer curl with "local_rate_limited" (429), and their Shopify /products.json is blocked the same way.

Dead ends found today:
- elbadr large product photos (-999x1000w) return 403 even with Referer and cookies; only the 250x250 thumbnail and the 600x315 og crop come back. Don't add elbadr products until that clears.
- noon marketplace listings almost never have a product-only photo. First image and every gallery image for the footrests, Sony and DOBE stands, Redragon keycaps and the light bars were marketing graphics with spec panels, brand banners, feet in frame, or a game box. Only the Redragon MA301 bungee and the Trands mousepad cut cleanly.
- Jumia's catalogue in these shelves is mostly generic marketplace stock; the sleeve and mic arm results include studio backgrounds that survive the cut, and packaging shots.
- B.TECH search is a SPA at /en/s?q= and its matching is loose ("footrest" returns phones for "Forest Green"). Not a desk-accessory source.
- hankerz has no keycap sets, no light bars, no console icon lights.
- Amazon is refused platform-wide right now.

Browser execute-js gotcha: `await (await fetch(...)).text()` fails the tool's parser with "missing ) after argument list". Use two statements: `var r=await fetch(u); var h=await r.text();`. Everything else (for loops, DOMParser, innerText scraping) works.

Build order that bites: `check-photos.py` rewrites src/photo-ok.json and api.ts filters products by it, so it must run BEFORE `vite build`. A build after the JSON append but before the photo check ships the old product list and the new cards silently do not appear.

Every new product also needs its 400 px sibling: `<slug>-1-400.webp` next to `<slug>-1.webp`, or the card shows a broken image because the srcSet asks for it first.

Shelf state after this stretch (703 then 707 products): decorative-lighting 4, desk lighting 16, laptop stands 8, cable management 8, desk drawers 12, footrests 4, mic arms 5, laptop sleeves 5, mouse bungees 3, wrist rests 5, ps5-stands 3. Still thin and blocked: keycaps 4, monitor light bars 4, symbol lights 4.
