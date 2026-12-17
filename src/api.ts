// The only file that talks to a backend. Every function is async and returns plain data,
// so swapping the localStorage store below for Supabase calls does not touch any component.
import seed from './products.json'
import photoOk from './photo-ok.json'
import cats from './cats.json'
import seedReviews from './reviews.json'
import type { CartLine, Order, OrderStatus, Product, ProductInput, Query, Rating, Review, Role, User } from './types'

const KEY = {
  products: 'bench-products-v3',
  accounts: 'bench-accounts-v1',
  session: 'bench-session-v1',
  orders: 'bench-orders-v1',
  messages: 'bench-messages-v1',
}

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch { return fallback }
}
const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value))

// Products live in memory, seeded from the catalogue JSON the first time, then persisted
// so admin edits survive a reload. Supabase: supabase.from('products').
// A product only reaches the storefront if its photo passed the blank-tile check in
// src/photo-ok.json. Regenerate that list with `python3 scripts/check-photos.py`.
const PHOTO_OK = new Set(photoOk as string[])
const seedProducts = (seed as unknown as Product[]).filter((p) => PHOTO_OK.has(p.id))
let products: Product[] = read<Product[]>(KEY.products, seedProducts).filter(
  (p) => PHOTO_OK.has(p.id) || !seedProducts.some((s) => s.id === p.id),
)

export const latency = (ms = 450) => new Promise((r) => setTimeout(r, ms))

export const FREE_DELIVERY_FROM = 3000
export const shippingFor = (subtotal: number, city: string) =>
  subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : ['cairo', 'giza'].includes(city.toLowerCase()) ? 60 : 95

export function allProductsSync() { return products }

// Categories and brands are editable in the admin, so they live next to the products
// rather than in the JSON only. Supabase: two more tables.
const CAT_KEY = 'bench-cats-v3'
const BRAND_KEY = 'bench-brands-v2'
const seedCats = (cats as [string, string][]).map(([slug, name]) => ({ slug, name }))
let catList = read<{ slug: string; name: string }[]>(CAT_KEY, seedCats)
let brandList = read<string[]>(BRAND_KEY, [...new Set((seed as unknown as Product[]).map((p) => p.brand))].sort())

export function categoriesSync() { return catList }
export function brandsSync() { return brandList }

export async function listCategories() {
  return catList.map((c) => ({ ...c, count: products.filter((p) => p.category === c.slug).length }))
}
// A shelf needs at least this many products before it is offered as a category in the
// menus. A single product reads as padding; two is a shelf. Nothing is deleted: the products stay in
// All products, in search and on their own pages, and the category page still answers
// at /shop?category=slug. Raise a shelf back to three products and it reappears by itself.
export const MIN_MENU_PRODUCTS = 2
export async function listMenuCategories() {
  return (await listCategories()).filter((c) => c.count >= MIN_MENU_PRODUCTS)
}
export async function listBrands() {
  const used = new Set(products.map((p) => p.brand))
  return [...new Set([...brandList, ...used])].sort()
}

export async function createCategory(name: string) {
  await latency(200)
  const clean = name.trim()
  if (clean.length < 2) throw new Error('Give the category a name.')
  const base = slugify(clean)
  if (!base) throw new Error('That name has no letters or numbers in it.')
  if (catList.some((c) => c.slug === base)) throw new Error('That category already exists.')
  const next = [...catList, { slug: base, name: clean }]
  catList = next
  write(CAT_KEY, next)
  return next[next.length - 1]
}

export async function renameCategory(slug: string, name: string) {
  await latency(200)
  const clean = name.trim()
  if (clean.length < 2) throw new Error('Give the category a name.')
  catList = catList.map((c) => (c.slug === slug ? { ...c, name: clean } : c))
  write(CAT_KEY, catList)
}

export async function deleteCategory(slug: string) {
  await latency(200)
  if (products.some((p) => p.category === slug)) throw new Error('Move its products to another category first.')
  catList = catList.filter((c) => c.slug !== slug)
  write(CAT_KEY, catList)
}

export async function createBrand(name: string) {
  await latency(200)
  const clean = name.trim()
  if (clean.length < 1) throw new Error('Give the brand a name.')
  if (brandList.some((b) => b.toLowerCase() === clean.toLowerCase())) throw new Error('That brand already exists.')
  brandList = [...brandList, clean].sort()
  write(BRAND_KEY, brandList)
  return clean
}

export async function deleteBrand(name: string) {
  await latency(150)
  if (products.some((p) => p.brand === name)) throw new Error('Move its products to another brand first.')
  brandList = brandList.filter((b) => b !== name)
  write(BRAND_KEY, brandList)
}

const haystack = (p: Product) => (p.brand + ' ' + p.name + ' ' + p.category.replace('-', ' ') + ' ' + p.blurb).toLowerCase()
const words = (q: string) => q.trim().toLowerCase().split(/\s+/).filter(Boolean)
// How far a typed word may be off. Short words have to be exact, or a single
// letter would pull in half the catalogue.
const slackFor = (w: string) => (w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0)

// Plain edit distance, with an early exit once it is past the allowance.
function editsBetween(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost)
      if (row[j] < best) best = row[j]
    }
    if (best > max) return max + 1
    prev = row
  }
  return prev[b.length]
}

const tokensCache = new WeakMap<Product, string[]>()
function tokensOf(p: Product) {
  let t = tokensCache.get(p)
  if (!t) { t = haystack(p).split(/[^a-z0-9]+/).filter(Boolean); tokensCache.set(p, t) }
  return t
}

// One typed word against the words of a product: a plain substring hit first,
// then a small edit distance so "keybord" still reaches keyboards.
const tokenHits = (w: string, tokens: string[]) => {
  if (tokens.some((t) => t.includes(w))) return true
  const max = slackFor(w)
  return max > 0 && tokens.some((t) => t.length > 2 && editsBetween(w, t, max) <= max)
}

export const matches = (p: Product, q: string) => {
  const ws = words(q)
  if (!ws.length) return true
  const tokens = tokensOf(p)
  return ws.every((w) => tokenHits(w, tokens))
}

// Header search: same matcher as the shop page, capped for the dropdown.
export function searchSync(q: string, limit = 6): Product[] {
  if (!words(q).length) return []
  return products.filter((p) => matches(p, q)).slice(0, limit)
}
export function countMatches(q: string) {
  if (!words(q).length) return 0
  return products.filter((p) => matches(p, q)).length
}

// Every word in the catalogue, built once, used to guess what a misspelled word meant.
let vocabCache: string[] | null = null
function vocab() {
  if (!vocabCache) {
    const s = new Set<string>()
    for (const p of products) for (const t of tokensOf(p)) if (t.length > 2) s.add(t)
    vocabCache = [...s]
  }
  return vocabCache
}

// "Did you mean": swap each word that hits nothing for the nearest catalogue
// word, and keep the rewrite only when it actually finds something.
export function suggestQuery(q: string): string | null {
  const ws = words(q)
  if (!ws.length) return null
  const v = vocab()
  let changed = false
  const fixed = ws.map((w) => {
    if (v.some((t) => t.includes(w))) return w
    const max = Math.max(slackFor(w), 1)
    let best = '', bestD = max + 1
    for (const t of v) {
      if (Math.abs(t.length - w.length) > max) continue
      const d = editsBetween(w, t, max)
      if (d < bestD) { bestD = d; best = t }
    }
    if (best) { changed = true; return best }
    return w
  })
  if (!changed) return null
  const out = fixed.join(' ')
  return countMatches(out) > 0 ? out : null
}

// The shelves worth offering when a search comes back empty.
export function popularCategories(limit = 4) {
  return catList
    .map((c) => ({ ...c, count: products.filter((p) => p.category === c.slug).length }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

export async function listProducts(q: Query = {}): Promise<Product[]> {
  // Supabase: supabase.from('products').select().eq('category', q.category)...
  await latency()
  let r = products.filter(
    (p) =>
      (!q.category || p.category === q.category) &&
      (!q.brand || p.brand === q.brand) &&
      (!q.inStock || p.inStock) &&
      (!q.min || p.price >= q.min) &&
      (!q.max || p.price <= q.max) &&
      (!q.q || matches(p, q.q)),
  )
  if (q.sort === 'price-asc') r = [...r].sort((a, b) => a.price - b.price)
  if (q.sort === 'price-desc') r = [...r].sort((a, b) => b.price - a.price)
  return r
}
export async function getProduct(slug: string) {
  await latency(350)
  return products.find((p) => p.slug === slug) ?? null
}
export function productSync(id: string) {
  return products.find((p) => p.id === id)
}
export function variantOf(p: Product, label?: string) {
  return label ? p.variants.find((v) => v.label === label) : undefined
}
// The price a line actually costs: the variant's own price when it has one.
export function unitPrice(p: Product, label?: string) {
  return variantOf(p, label)?.price ?? p.price
}
export function variantImages(p: Product, label?: string) {
  const v = variantOf(p, label)
  return v?.images && v.images.length > 0 ? v.images : p.images
}
export async function featured() {
  await latency(300)
  return ['logitech-g-pro-x-superlight-2','steelseries-apex-pro-tkl-gen-3','hyperx-cloud-iii-wired','hyperx-quadcast-2-s','pout-hands3-pro-fast-charging-mouse-pad','pout-eyes13-single-monitor-arm','aula-f75he-magnetic-75','steelseries-arctis-nova-7-wireless-gen-2','styrspel-gaming-chair-red','tertial-work-lamp-dark-grey']
    .map((s) => products.find((p) => p.slug === s)).filter(Boolean) as Product[]
}

export async function bestsellers() {
  await latency(300)
  // No backend, so there are no real orders to rank. This is a curated ordering of the
  // highest volume desk items by category depth and entry price, and it is labelled as
  // such in the README.
  return ['redragon-p003-suzaku-extended','razer-deathadder-essential','redragon-k607-aps-low-profile-tkl','logitech-g335-wired-headset','redragon-p018-large','logitech-g502-hero','skrutt-desk-pad','razer-kraken-x-lite','redragon-k552-kumara-tkl','razer-kraken-v3-x','pout-hands3-charging-mouse-pad']
    .map((s) => products.find((p) => p.slug === s)).filter(Boolean) as Product[]
}

export const similarCategories: Record<string, string[]> = {
  keyboards: ['mousepads', 'desk-mats', 'mice', 'cables'],
  keycaps: ['keyboards', 'cables', 'mousepads'],
  lightbars: ['lighting', 'monitors', 'monitor-arms'],
  fans: ['desk', 'smart-lighting', 'power'],
  consoles: ['controllers', 'headsets', 'monitors'],
  mice: ['mousepads', 'desk-mats', 'keyboards', 'cables'],
  mousepads: ['desk-mats', 'mice', 'keyboards'],
  'desk-mats': ['mousepads', 'chairs', 'footrests'],
  headsets: ['headphone-stands', 'microphones', 'webcams'],
  microphones: ['streaming', 'headphone-stands', 'speakers'],
  webcams: ['streaming', 'microphones', 'monitors'],
  monitors: ['monitor-arms', 'monitor-stands', 'cables'],
  'monitor-arms': ['monitors', 'monitor-stands', 'desk'],
  'monitor-stands': ['monitors', 'monitor-arms', 'laptop-stands'],
  chairs: ['footrests', 'desk', 'desk-mats'],
  desk: ['monitor-arms', 'cable-trays', 'shelves'],
  lighting: ['smart-lighting', 'decor', 'charging'],
  'smart-lighting': ['lighting', 'decor', 'streaming'],
  decor: ['greenery', 'figures', 'clocks'],
  posters: ['lighting', 'decor', 'figures'],
  stationery: ['desk', 'storage', 'clocks'],
  figures: ['decor', 'shelves', 'clocks'],
  greenery: ['decor', 'storage', 'shelves'],
  storage: ['shelves', 'cable-trays', 'decor'],
  shelves: ['storage', 'decor', 'cable-trays'],
  'cable-trays': ['cables', 'power', 'storage'],
  cables: ['cable-trays', 'hubs', 'power'],
  power: ['cables', 'charging', 'cable-trays'],
  charging: ['cables', 'power', 'hubs'],
  hubs: ['cables', 'charging', 'laptop-stands'],
  'laptop-stands': ['laptop-cooling', 'hubs', 'desk'],
  'laptop-cooling': ['laptop-stands', 'desk-mats', 'cables'],
  'phone-stands': ['clocks', 'charging', 'desk'],
  clocks: ['decor', 'phone-stands', 'figures'],
  controllers: ['figures', 'headsets', 'streaming'],
  streaming: ['microphones', 'webcams', 'smart-lighting'],
  speakers: ['microphones', 'streaming', 'lighting'],
  bags: ['laptop-stands', 'hubs', 'laptop-cooling'],
  'headphone-stands': ['headsets', 'microphones', 'desk'],
  footrests: ['chairs', 'desk-mats', 'desk'],
  drives: ['storage', 'hubs', 'cables'],
}

// ---- admin CRUD (localStorage for now, Supabase later) ----
export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const uniqueSlug = (base: string, ignoreId?: string) => {
  let slug = base || 'product'
  let n = 2
  while (products.some((p) => p.slug === slug && p.id !== ignoreId)) slug = base + '-' + n++
  return slug
}

export async function createProduct(input: ProductInput): Promise<Product> {
  await latency(250)
  const slug = uniqueSlug(slugify(input.slug || input.name))
  const p: Product = { ...input, id: 'p-' + slug + '-' + Date.now().toString(36), slug, variants: input.variants ?? [] }
  products = [p, ...products]
  write(KEY.products, products)
  return p
}

export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  await latency(250)
  const current = products.find((p) => p.id === id)
  if (!current) throw new Error('Product not found.')
  const slug = input.slug && input.slug !== current.slug ? uniqueSlug(slugify(input.slug), id) : current.slug
  const next: Product = { ...current, ...input, slug, id }
  products = products.map((p) => (p.id === id ? next : p))
  write(KEY.products, products)
  return next
}

export async function deleteProduct(id: string) {
  await latency(200)
  products = products.filter((p) => p.id !== id)
  write(KEY.products, products)
}

export async function resetCatalogue() {
  await latency(200)
  products = seed as unknown as Product[]
  catList = seedCats
  brandList = [...new Set((seed as unknown as Product[]).map((p) => p.brand))].sort()
  write(KEY.products, products)
  write(CAT_KEY, catList)
  write(BRAND_KEY, brandList)
}

// ---- local accounts ----
type Account = { name: string; email: string; hash: string; since: string; role: Role }

const hash = async (value: string) => {
  const salted = 'bench::' + value
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salted))
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  let h = 5381
  for (let i = 0; i < salted.length; i++) h = ((h << 5) + h + salted.charCodeAt(i)) | 0
  return 'fallback-' + (h >>> 0).toString(16)
}

// One seeded admin so the panel can be opened on a fresh browser. Demo boundary only:
// a real deployment gets roles from Supabase auth plus row policies.
export const ADMIN_EMAIL = 'benchadmin@gmail.com'
export const ADMIN_PASSWORD = 'benchTest123'

const accounts = (): Account[] => read<Account[]>(KEY.accounts, [])
export async function ensureSeedAdmin() {
  const list = read<Account[]>(KEY.accounts, [])
  if (list.some((a) => a.email === ADMIN_EMAIL)) return
  const seeded: Account = { name: 'BENCH Admin', email: ADMIN_EMAIL, hash: await hash(ADMIN_PASSWORD), since: '2026-11-24T09:36:00.000Z', role: 'admin' }
  write(KEY.accounts, [...list, seeded])
}
const publicUser = (a: Account): User => ({ name: a.name, email: a.email, since: a.since, role: a.role })

export function currentUser(): User | null {
  return read<User | null>(KEY.session, null)
}

export async function signIn(email: string, password: string): Promise<User> {
  await latency(500)
  const mail = email.trim().toLowerCase()
  if (!mail.includes('@')) throw new Error('Enter a valid email address.')
  if (password.length < 6) throw new Error('Password needs at least 6 characters.')
  const found = accounts().find((a) => a.email === mail)
  if (!found) throw new Error('No account with that email on this device. Create one first.')
  if (found.hash !== (await hash(password))) throw new Error('Wrong password for that email.')
  const user = publicUser(found)
  write(KEY.session, user)
  return user
}

export async function signUp(name: string, email: string, password: string): Promise<User> {
  await latency(600)
  const mail = email.trim().toLowerCase()
  if (!name.trim()) throw new Error('Add your name.')
  if (!mail.includes('@')) throw new Error('Enter a valid email address.')
  if (password.length < 8) throw new Error('Use a password of 8 characters or more.')
  const all = accounts()
  if (all.some((a) => a.email === mail)) throw new Error('That email already has an account. Sign in instead.')
  const account: Account = { name: name.trim(), email: mail, hash: await hash(password), since: new Date().toISOString(), role: 'customer' }
  write(KEY.accounts, [...all, account])
  const user = publicUser(account)
  write(KEY.session, user)
  return user
}

export function signOut() {
  localStorage.removeItem(KEY.session)
}

export async function resetPassword(email: string) {
  await latency(500)
  if (!email.includes('@')) throw new Error('Enter a valid email address.')
}

// ---- orders and contact messages ----
export async function placeOrder(o: Omit<Order, 'id' | 'createdAt' | 'status' | 'timeline'>): Promise<Order> {
  await latency(800)
  const createdAt = new Date().toISOString()
  const order: Order = { ...o, id: 'BN-' + Math.floor(100000 + Math.random() * 900000), createdAt, status: 'placed', timeline: [{ status: 'placed', at: createdAt }] }
  write(KEY.orders, [order, ...readOrders()])
  return order
}
export async function getOrder(id: string): Promise<Order | null> {
  await latency(300)
  return readOrders().find((o) => o.id === id.toUpperCase()) ?? null
}
export async function ordersFor(email: string): Promise<Order[]> {
  await latency(300)
  const mail = email.trim().toLowerCase()
  return readOrders().filter((o) => o.email.toLowerCase() === mail)
}

// Orders placed before statuses existed read back with the status they must have had.
function readOrders(): Order[] {
  return read<Order[]>(KEY.orders, []).map((o) => ({
    ...o,
    status: o.status ?? 'placed',
    timeline: o.timeline && o.timeline.length ? o.timeline : [{ status: 'placed' as const, at: o.createdAt }],
  }))
}
const writeOrders = (rows: Order[]) => write(KEY.orders, rows)

export const ORDER_STEPS: OrderStatus[] = ['placed', 'packed', 'shipped', 'delivered']
export const canCancel = (o: Order) => o.status === 'placed' || o.status === 'packed'
export const canReturn = (o: Order) =>
  o.status === 'delivered' && !o.returnRequest && Date.now() - new Date(o.timeline.find((e) => e.status === 'delivered')?.at ?? o.createdAt).getTime() < 14 * 24 * 3600 * 1000

export function allOrdersSync(): Order[] {
  return readOrders().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
export async function setOrderStatus(id: string, status: OrderStatus): Promise<Order> {
  await latency(250)
  const rows = readOrders()
  const at = rows.findIndex((o) => o.id === id)
  if (at < 0) throw new Error('That order is not on this device.')
  const order: Order = { ...rows[at], status, timeline: [...rows[at].timeline.filter((e) => e.status !== status), { status, at: new Date().toISOString() }] }
  rows[at] = order
  writeOrders(rows)
  return order
}
export async function cancelOrder(id: string, reason: string): Promise<Order> {
  await latency(300)
  const rows = readOrders()
  const at = rows.findIndex((o) => o.id === id)
  if (at < 0) throw new Error('That order is not on this device.')
  if (!canCancel(rows[at])) throw new Error('This order has already left the warehouse, so it cannot be cancelled.')
  const at2 = new Date().toISOString()
  const order: Order = { ...rows[at], status: 'cancelled', timeline: [...rows[at].timeline, { status: 'cancelled', at: at2 }], returnRequest: reason.trim() ? { at: at2, reason: reason.trim() } : rows[at].returnRequest }
  rows[at] = order
  writeOrders(rows)
  return order
}
export async function requestReturn(id: string, reason: string): Promise<Order> {
  await latency(300)
  const rows = readOrders()
  const at = rows.findIndex((o) => o.id === id)
  if (at < 0) throw new Error('That order is not on this device.')
  if (!canReturn(rows[at])) throw new Error('Returns open once the order is delivered, for 14 days.')
  const order: Order = { ...rows[at], returnRequest: { at: new Date().toISOString(), reason: reason.trim() } }
  rows[at] = order
  writeOrders(rows)
  return order
}
export async function findOrder(id: string, email: string): Promise<Order | null> {
  await latency(350)
  const mail = email.trim().toLowerCase()
  return readOrders().find((o) => o.id.toUpperCase() === id.trim().toUpperCase() && o.email.toLowerCase() === mail) ?? null
}

// Reviews sit next to orders and accounts: seeded once, then kept in this browser so a
// review survives a reload and one customer can only review a product once.
// Supabase: supabase.from('reviews').select().eq('product_id', id).
const REV_KEY = 'bench-reviews-v1'
let reviews: Review[] = read<Review[]>(REV_KEY, seedReviews as Review[])

const buildRatings = () => {
  const sums: Record<string, { sum: number; count: number }> = {}
  for (const r of reviews) {
    const row = (sums[r.productId] ??= { sum: 0, count: 0 })
    row.sum += r.rating
    row.count += 1
  }
  const out: Record<string, Rating> = {}
  for (const [id, row] of Object.entries(sums)) out[id] = { avg: row.sum / row.count, count: row.count }
  return out
}
let ratingIndex = buildRatings()

export function ratingOf(productId: string): Rating {
  return ratingIndex[productId] ?? { avg: 0, count: 0 }
}
export function reviewsFor(productId: string): Review[] {
  return reviews.filter((r) => r.productId === productId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
export function reviewsBy(email: string): Review[] {
  const mail = email.trim().toLowerCase()
  return reviews.filter((r) => r.email.toLowerCase() === mail).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function saveReview(input: { productId: string; email: string; name: string; rating: number; title: string; body: string }): Promise<Review> {
  await latency(400)
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) throw new Error('Give the product a rating from 1 to 5.')
  const body = input.body.trim()
  if (body.length < 10) throw new Error('Write a few words about the product.')
  const mail = input.email.trim().toLowerCase()
  const at = reviews.findIndex((r) => r.productId === input.productId && r.email.toLowerCase() === mail)
  const row: Review = {
    id: at >= 0 ? reviews[at].id : 'RV-' + String(200000 + reviews.length + 1),
    productId: input.productId, name: input.name.trim() || 'Customer', email: mail,
    rating: input.rating, title: input.title.trim().slice(0, 80), body: body.slice(0, 900),
    createdAt: new Date().toISOString(),
  }
  reviews = at >= 0 ? reviews.map((r, i) => (i === at ? row : r)) : [row, ...reviews]
  write(REV_KEY, reviews)
  ratingIndex = buildRatings()
  return row
}

export async function deleteReview(id: string, email: string): Promise<void> {
  await latency(250)
  const mail = email.trim().toLowerCase()
  reviews = reviews.filter((r) => !(r.id === id && r.email.toLowerCase() === mail))
  write(REV_KEY, reviews)
  ratingIndex = buildRatings()
}

export type Message = { id: string; name: string; email: string; subject: string; message: string; at: string }
export async function sendMessage(input: Omit<Message, 'id' | 'at'>): Promise<Message> {
  await latency(600)
  const msg: Message = { ...input, id: 'msg-' + Date.now().toString(36), at: new Date().toISOString() }
  write(KEY.messages, [msg, ...read<Message[]>(KEY.messages, [])])
  return msg
}

// VAT. Egypt's standard rate is 14%. The rate lives on each product (vatRate) and falls
// back to this default, so the arithmetic is per product instead of a constant in the views.
// Supabase: a vat_rate column on products.
export const DEFAULT_VAT_RATE = 14
export const vatRateOf = (p: { vatRate?: number } | undefined) => p?.vatRate ?? DEFAULT_VAT_RATE
// The VAT already inside a gross price: gross * rate / (100 + rate).
export const vatInside = (gross: number, rate: number) => Math.round((gross * rate) / (100 + rate))
// The rate to print when a set of products shares one rate, or null when they do not.
export function sharedVatRate(products: { vatRate?: number }[]) {
  const rates = [...new Set(products.map(vatRateOf))]
  return rates.length === 1 ? rates[0] : null
}
export const catalogueVatRate = () => sharedVatRate(products)

// Promo codes and the bundle offer are store rules, kept in one place so the cart, the
// checkout and the order page always agree on the money.
// Supabase: a promos table with the same shape.
export type Promo = { code: string; label: string; kind: 'percent' | 'amount' | 'shipping'; value: number; min: number }
export const PROMOS: Promo[] = [
  { code: 'BENCH10', label: '10% off', kind: 'percent', value: 10, min: 2000 },
  { code: 'SETUP500', label: 'EGP 500 off', kind: 'amount', value: 500, min: 10000 },
  { code: 'FREESHIP', label: 'Free delivery', kind: 'shipping', value: 0, min: 0 },
]
export const BUNDLE_PERCENT = 10

const basePrice = (id: string) => productSync(id)?.price ?? 0
export function bundleSavingFor(lines: CartLine[], bundle: { a: string; b: string } | null): number {
  if (!bundle) return 0
  if (!lines.some((l) => l.productId === bundle.a) || !lines.some((l) => l.productId === bundle.b)) return 0
  return Math.round(Math.min(basePrice(bundle.a), basePrice(bundle.b)) * BUNDLE_PERCENT / 100)
}

export type Totals = {
  subtotal: number; shipping: number; bundleSaving: number; promoDiscount: number
  discount: number; total: number; promo: Promo | null; promoMin?: number
  // VAT inside the goods, VAT inside the delivery fee, their sum, and the rate when every
  // line in the cart shares one. The cart shows the goods part while the delivery fee is
  // still unknown; checkout and the order show the sum.
  vat: number; vatGoods: number; vatShipping: number; vatRate: number | null
}

export function computeTotals(lines: CartLine[], city: string, code: string, bundle: { a: string; b: string } | null): Totals {
  const subtotal = lines.reduce((a, l) => { const p = productSync(l.productId); return a + l.qty * (p ? unitPrice(p, l.variant) : 0) }, 0)
  let shipping = shippingFor(subtotal, city)
  const promo = PROMOS.find((x) => x.code === code.trim().toUpperCase()) ?? null
  let promoDiscount = 0
  let promoMin: number | undefined
  if (promo) {
    if (subtotal < promo.min) promoMin = promo.min
    else if (promo.kind === 'percent') promoDiscount = Math.round(subtotal * promo.value / 100)
    else if (promo.kind === 'amount') promoDiscount = Math.min(promo.value, subtotal)
    else shipping = 0
  }
  const bundleSaving = bundleSavingFor(lines, bundle)
  const discount = promoDiscount + bundleSaving
  // VAT sits inside what the customer pays. Two parts to the taxable value:
  // the goods, each line at its own product rate, and the delivery fee the shop charges,
  // which Egyptian VAT Law 67/2016 art. 10(2) brings into the taxable value as an
  // incidental charge of the supply, at the standard rate.
  // A discount reduces the taxable amount, so it comes off the goods in proportion first.
  const goodsAfterDiscount = Math.max(0, subtotal - discount)
  const ratio = subtotal > 0 ? goodsAfterDiscount / subtotal : 0
  let vatExact = 0
  const rates: number[] = []
  for (const l of lines) {
    const p = productSync(l.productId)
    if (!p) continue
    const rate = vatRateOf(p)
    rates.push(rate)
    vatExact += (unitPrice(p, l.variant) * l.qty * ratio * rate) / (100 + rate)
  }
  const vatGoods = Math.round(vatExact)
  vatExact += (shipping * DEFAULT_VAT_RATE) / (100 + DEFAULT_VAT_RATE)
  const vat = Math.round(vatExact)
  const vatShipping = vat - vatGoods
  const vatRate = [...new Set(rates)].length === 1 ? rates[0] : null
  return { subtotal, shipping, bundleSaving, promoDiscount, discount, total: Math.max(0, subtotal - discount + shipping), promo, promoMin, vat, vatGoods, vatShipping, vatRate }
}
