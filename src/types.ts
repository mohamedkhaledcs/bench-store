export type Variant = {
  label: string; soldOut: boolean
  // Optional per-variant overrides. A variant that carries its own price, photo or
  // spec list is what the page shows when it is selected.
  color?: string; price?: number; images?: string[]; specs?: string[]
  source?: { retailer: string; handle: string }
}
export type Product = {
  id: string; slug: string; name: string; brand: string; category: string; price: number
  blurb: string; specs: string[]; images: string[]; inStock: boolean; variants: Variant[]
  // Egypt's standard rate is 14. Kept per product so a zero-rated or different-rate item
  // can exist without touching the arithmetic.
  vatRate?: number
  source: { retailer: string; handle: string }
}
export type CartLine = { productId: string; variant?: string; qty: number }
export type OrderStatus = 'placed' | 'packed' | 'shipped' | 'delivered' | 'cancelled'
export type OrderEvent = { status: OrderStatus; at: string }
export type ReturnRequest = { at: string; reason: string }
export type Order = {
  id: string; lines: { name: string; variant?: string; qty: number; price: number; image: string }[]
  subtotal: number; shipping: number; total: number; email: string; city: string; createdAt: string
  // The VAT portion of this order at the rates the products carried when it was placed.
  vat?: number
  discount?: number
  promo?: string
  status: OrderStatus
  timeline: OrderEvent[]
  returnRequest?: ReturnRequest
}
export type Query = { category?: string; brand?: string; q?: string; inStock?: boolean; min?: number; max?: number; sort?: string }
export type Review = {
  id: string; productId: string; name: string; email: string
  rating: number; title: string; body: string; createdAt: string
  // Seeded demo reviews carry this so they are easy to tell apart and remove.
  sample?: boolean
}
export type Rating = { avg: number; count: number }

export type Role = 'admin' | 'customer'
export type User = { name: string; email: string; since: string; role: Role }
export type ProductInput = Omit<Product, 'id' | 'slug'> & { slug?: string }
