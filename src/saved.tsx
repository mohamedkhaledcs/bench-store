import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

type Saved = {
  wishlist: string[]
  compare: string[]
  toggleWish: (id: string) => void
  inWish: (id: string) => boolean
  toggleCompare: (id: string) => void
  inCompare: (id: string) => boolean
  clearCompare: () => void
}

const C = createContext<Saved>(null!)
export const useSaved = () => useContext(C)

const load = (key: string) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(v) ? (v.filter((x) => typeof x === 'string') as string[]) : []
  } catch { return [] }
}

export const COMPARE_LIMIT = 3

export function SavedProvider({ children }: { children: ReactNode }) {
  const [wishlist, setWishlist] = useState<string[]>(() => load('bench-wishlist'))
  const [compare, setCompare] = useState<string[]>(() => load('bench-compare'))
  useEffect(() => localStorage.setItem('bench-wishlist', JSON.stringify(wishlist)), [wishlist])
  useEffect(() => localStorage.setItem('bench-compare', JSON.stringify(compare)), [compare])
  const v = useMemo<Saved>(() => ({
    wishlist, compare,
    toggleWish: (id) => setWishlist((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id])),
    inWish: (id) => wishlist.includes(id),
    toggleCompare: (id) => setCompare((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length >= COMPARE_LIMIT ? [...l.slice(1), id] : [...l, id])),
    inCompare: (id) => compare.includes(id),
    clearCompare: () => setCompare([]),
  }), [wishlist, compare])
  return <C.Provider value={v}>{children}</C.Provider>
}
