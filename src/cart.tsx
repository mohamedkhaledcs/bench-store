import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { CartLine } from './types'
import { productSync, shippingFor, unitPrice } from './api'
import { formatEGP } from './i18n'

type Ctx = {
  lines: CartLine[]; open: boolean; setOpen: (v: boolean) => void
  add: (productId: string, variant: string | undefined, qty: number) => void
  addBundle: (a: string, b: string) => void
  setQty: (i: number, qty: number) => void; remove: (i: number) => void; clear: () => void
  count: number; subtotal: number
  promo: string; setPromo: (code: string) => void
  bundle: { a: string; b: string } | null
}
const C = createContext<Ctx>(null!)
export const useCart = () => useContext(C)
export const egp = (n: number) => formatEGP(n)

export function CartProvider({ children }: { children: ReactNode }) {
  // A cart line is only ever an id and a quantity. Prices are read from the catalogue
  // at render time, so a cart can never carry a stale or wrong price.
  const [lines, setLines] = useState<CartLine[]>(() => {
    try {
      const raw: CartLine[] = JSON.parse(localStorage.getItem('bench-cart') || '[]')
      return raw.filter((l) => l && typeof l.productId === 'string' && !!productSync(l.productId))
    } catch { return [] }
  })
  const [open, setOpen] = useState(false)
  const [promo, setPromoState] = useState<string>(() => { try { return localStorage.getItem('bench-promo') || '' } catch { return '' } })
  const [bundle, setBundle] = useState<{ a: string; b: string } | null>(() => { try { return JSON.parse(localStorage.getItem('bench-bundle') || 'null') } catch { return null } })
  useEffect(() => localStorage.setItem('bench-promo', promo), [promo])
  useEffect(() => localStorage.setItem('bench-bundle', JSON.stringify(bundle)), [bundle])
  useEffect(() => localStorage.setItem('bench-cart', JSON.stringify(lines)), [lines])
  const v = useMemo<Ctx>(() => ({
    lines, open, setOpen,
    add: (productId, variant, qty) => { setLines((l) => { const i = l.findIndex((x) => x.productId === productId && x.variant === variant); if (i >= 0) return l.map((x, k) => (k === i ? { ...x, qty: x.qty + qty } : x)); return [...l, { productId, variant, qty }] }); setOpen(true) },
    setQty: (i, qty) => setLines((l) => l.map((x, k) => (k === i ? { ...x, qty: Math.max(1, Math.min(9, qty)) } : x))),
    remove: (i) => setLines((l) => l.filter((_, k) => k !== i)),
    addBundle: (a, b) => {
      setLines((l) => {
        const next = [...l]
        for (const id of [a, b]) {
          const p = productSync(id)
          if (!p) continue
          const at = next.findIndex((x) => x.productId === id && x.variant === undefined)
          if (at >= 0) next[at] = { ...next[at], qty: next[at].qty + 1 }
          else next.push({ productId: id, variant: undefined, qty: 1 })
        }
        return next
      })
      setBundle({ a, b })
      setOpen(true)
    },
    promo, setPromo: (code) => setPromoState(code.trim().toUpperCase()), bundle,
    clear: () => { setLines([]); setBundle(null) },
    count: lines.reduce((a, b) => a + b.qty, 0),
    subtotal: lines.reduce((a, b) => { const p = productSync(b.productId); return a + b.qty * (p ? unitPrice(p, b.variant) : 0) }, 0),
  }), [lines, open, promo, bundle])
  return <C.Provider value={v}>{children}</C.Provider>
}
export { shippingFor }
