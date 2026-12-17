import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { egp, useCart, shippingFor } from './cart'
import { useSaved } from './saved'
import { useAuth } from './auth'
import { useI18n } from './i18n'
import { productSync, FREE_DELIVERY_FROM, searchSync, countMatches, suggestQuery, popularCategories, listMenuCategories, catalogueVatRate, DEFAULT_VAT_RATE } from './api'

const AUTH = ['/signin', '/signup', '/forgot-password']

function SearchBox({ autoFocus = false, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const box = useRef<HTMLDivElement>(null)
  const { t } = useI18n()
  const hits = useMemo(() => searchSync(q), [q])
  const total = useMemo(() => countMatches(q), [q])
  const typed = q.trim().length > 0
  const hint = useMemo(() => (typed ? suggestQuery(q) : null), [q, typed])
  const close = () => { setOpen(false); setQ(''); onDone?.() }
  const go = (to: string) => { close(); nav(to) }
  useEffect(() => {
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', away)
    return () => document.removeEventListener('mousedown', away)
  }, [])
  return (
    <div ref={box} className="relative w-full">
      <form onSubmit={(e) => { e.preventDefault(); if (typed) go('/shop?q=' + encodeURIComponent(q.trim())) }} role="search">
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4 4" /></svg>
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => { setQ(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); (e.target as HTMLInputElement).blur() } }}
          placeholder={t('Search keyboards, chairs, lamps')}
          aria-label={t('Search products')}
          className="w-full rounded-full border border-line bg-card/80 py-2 ps-10 pe-4 text-sm outline-none transition focus:border-accent"
        />
      </form>
      {open && typed && (
        <div className="absolute inset-x-0 top-12 z-50 overflow-hidden rounded-2xl border border-line bg-paper shadow-xl">
          {hint && (
            <button onClick={() => setQ(hint)} className="block w-full border-b border-line bg-tile/40 px-4 py-2.5 text-start text-xs text-mute hover:bg-tile">
              {t('Did you mean "{q}"?', { q: hint })}
            </button>
          )}
          {hits.length === 0 ? (
            <div className="px-4 py-4">
              <p className="text-sm text-mute">{t('No products match "{q}".', { q: q.trim() })}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-mute">{t('Try one of these')}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {popularCategories(4).map((c) => (
                  <button key={c.slug} onClick={() => go('/shop?category=' + c.slug)} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-ink">{t(c.name)}</button>
                ))}
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {hits.map((p) => (
                <li key={p.id}>
                  <Link to={`/product/${p.slug}`} onClick={close} className="flex items-center gap-3 px-3 py-2.5 hover:bg-tile/70">
                    <img src={p.images[0]} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-tile object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium" dir="ltr">{p.name}</span>
                      <span className="block text-xs text-mute"><span dir="ltr">{p.brand}</span> · {p.category.replace('-', ' ')}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{egp(p.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {total > 0 && (
            <button onClick={() => go('/shop?q=' + encodeURIComponent(q.trim()))} className="w-full border-t border-line bg-tile/50 px-4 py-2.5 text-start text-sm font-semibold hover:bg-tile">
              {t('See all {n} results for "{q}"', { n: total, q: q.trim() })}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function CartDrawer() {
  const { open, setOpen, lines, setQty, remove, subtotal } = useCart()
  const vatRate = catalogueVatRate()
  const nav = useNavigate()
  const { t } = useI18n()
  const left = Math.max(0, FREE_DELIVERY_FROM - subtotal)
  return (
    <div className={'fixed inset-0 z-50 ' + (open ? '' : 'pointer-events-none')} aria-hidden={!open}>
      <div onClick={() => setOpen(false)} className={'absolute inset-0 bg-ink/40 transition-opacity ' + (open ? 'opacity-100' : 'opacity-0')} />
      <aside className={'absolute end-0 top-0 flex h-full w-full max-w-md flex-col bg-paper transition-transform duration-300 ' + (open ? 'translate-x-0 shadow-2xl' : 'translate-x-full rtl:-translate-x-full')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-bold">{t('Your cart')}</h2>
          <button onClick={() => setOpen(false)} className="text-sm font-semibold text-mute hover:text-ink">{t('Close')}</button>
        </div>
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <p className="text-lg font-semibold">{t('Your cart is empty')}</p>
            <p className="mt-1 text-sm text-mute">{t('Add a keyboard, a mouse or a monitor arm and start the setup.')}</p>
            <button className="btn mt-6" onClick={() => { setOpen(false); nav('/shop') }}>{t('Browse the shop')}</button>
          </div>
        ) : (
          <>
            <div className="border-b border-line px-5 py-3 text-sm">
              {left > 0 ? <p>{t('Add {x} more for free delivery.', { x: egp(left) })}</p> : <p className="font-semibold text-ok">{t('You get free delivery.')}</p>}
              <div className="mt-2 h-1.5 rounded-full bg-tile"><div className="h-full rounded-full bg-accent" style={{ width: Math.min(100, (subtotal / FREE_DELIVERY_FROM) * 100) + '%' }} /></div>
            </div>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {lines.map((l, i) => { const p = productSync(l.productId)!; return (
                <li key={i} className="flex gap-4 py-4">
                  <img src={p.images[0]} alt="" className="h-20 w-20 rounded-xl bg-tile object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-mute" dir="ltr">{p.brand}</p>
                    <p className="truncate font-medium" dir="ltr">{p.name}</p>
                    {l.variant && <p className="text-xs text-mute" dir="ltr">{l.variant}</p>}
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-line text-sm">
                        <button className="px-3 py-1" onClick={() => setQty(i, l.qty - 1)} aria-label={t('Decrease')}>-</button>
                        <span className="w-5 text-center tabular-nums">{l.qty}</span>
                        <button className="px-3 py-1" onClick={() => setQty(i, l.qty + 1)} aria-label={t('Increase')}>+</button>
                      </div>
                      <span className="text-sm font-semibold tabular-nums">{egp(p.price * l.qty)}</span>
                    </div>
                    <button onClick={() => remove(i)} className="mt-1 text-xs text-mute underline">{t('Remove')}</button>
                  </div>
                </li>) })}
            </ul>
            <div className="border-t border-line px-5 py-4">
              <div className="flex justify-between text-sm"><span>{t('Subtotal')}</span><b className="tabular-nums">{egp(subtotal)}</b></div>
              <p className="mt-1 text-xs text-mute">{t('Prices include {r}% VAT. Delivery is calculated at checkout.', { r: vatRate ?? DEFAULT_VAT_RATE })}</p>
              <button className="btn mt-4 w-full" onClick={() => { setOpen(false); nav('/checkout') }}>{t('Checkout')}</button>
              <button className="btn-ghost mt-2 w-full" onClick={() => { setOpen(false); nav('/cart') }}>{t('View cart')}</button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}

// Category links follow the same rule as the shop: a shelf with fewer than
// MIN_MENU_PRODUCTS products is not offered in the menus. See listMenuCategories in api.ts.
const navSlug = (to: string) => (to.match(/category=([a-z0-9-]+)/) || [])[1]
const NAV = [
  ['/shop', 'Shop'],
  ['/shop?category=keyboards', 'Keyboards'],
  ['/shop?category=mice', 'Mouse'],
  ['/shop?category=chairs', 'Chairs'],
  ['/shop?category=lighting', 'Lighting'],
  ['/shop?category=decor', 'Decor'],
]

function LangToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useI18n()
  return (
    <button
      onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
      aria-label={t('Language')}
      title={t('Language')}
      className={'flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold transition hover:border-ink ' + (compact ? '' : '')}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18" /></svg>
      <span>{lang === 'en' ? 'العربية' : 'English'}</span>
    </button>
  )
}

export default function Layout() {
  const { count, setOpen } = useCart()
  const { wishlist, compare } = useSaved()
  const { user } = useAuth()
  const { t } = useI18n()
  const loc = useLocation()
  const [menu, setMenu] = useState(false)
  const [listed, setListed] = useState<Set<string> | null>(null)
  useEffect(() => { let live = true; listMenuCategories().then((c) => live && setListed(new Set(c.map((x) => x.slug)))); return () => { live = false } }, [])
  const vatRate = catalogueVatRate()
  const nav = NAV.filter(([to]) => { const slug = navSlug(to); return !slug || !listed || listed.has(slug) })
  const [search, setSearch] = useState(false)
  const isAuth = AUTH.includes(loc.pathname)
  useEffect(() => { window.scrollTo(0, 0); setMenu(false); setSearch(false) }, [loc.pathname])
  // The nav knows which item you are on from the route itself. A plain NavLink counts
  // /shop?category=mice as /shop, so every category link lit up at once; this compares the
  // category parameter as well.
  const navActive = (to: string) => {
    const [path, qs] = to.split('?')
    if (loc.pathname !== path) return false
    const want = new URLSearchParams(qs || '').get('category')
    const now = new URLSearchParams(loc.search).get('category')
    return want ? now === want : !now
  }
  const nl = (to: string) => 'navlink text-sm font-medium transition hover:text-accent ' + (navActive(to) ? 'text-accent' : '')
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-2 focus:text-sm focus:font-semibold focus:text-paper">{t('Skip to content')}</a>
      {!isAuth && <div className="bg-ink py-2 text-center text-xs font-medium text-paper">{t('Free delivery over EGP 3,000 · Cairo and Giza next day · 14-day returns')}</div>}
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="shrink-0 text-2xl font-black tracking-tight" dir="ltr">BENCH<span className="text-accent">.</span></Link>
          {!isAuth && (
            <nav className="hidden items-center gap-6 xl:flex">
              {nav.map(([to, label]) => <Link key={to} to={to} className={nl(to)} aria-current={navActive(to) ? 'page' : undefined}>{t(label)}</Link>)}
            </nav>
          )}
          {!isAuth && (
            <div className="ms-auto hidden w-full max-w-xs md:block lg:max-w-sm">
              <SearchBox />
            </div>
          )}
          <div className={'flex items-center gap-3 ' + (isAuth ? 'ms-auto' : 'ms-auto md:ms-0')}>
            {!isAuth && (
              <button className="md:hidden" aria-label={t('Search products')} aria-expanded={search} onClick={() => setSearch(!search)}>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4 4" /></svg>
              </button>
            )}
            <Link to="/wishlist" aria-label={t('Wishlist')} className="relative hidden items-center gap-1.5 text-sm font-medium hover:text-accent sm:flex">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20s-7-4.35-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5c0 5.15-7 9.5-7 9.5Z" /></svg>
              <span className="tabular-nums">{wishlist.length}</span>
            </Link>
            <div className="hidden lg:block"><LangToggle /></div>
            <Link to={user ? '/account' : '/signin'} className="hidden whitespace-nowrap text-sm font-medium hover:text-accent lg:block">{user ? user.name.split(' ')[0] : t('Sign in')}</Link>
            <button onClick={() => setOpen(true)} className="relative flex items-center gap-2 whitespace-nowrap rounded-full border border-ink/20 px-4 py-2 text-sm font-semibold hover:border-ink">
              {t('Your cart')}<span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] text-paper tabular-nums">{count}</span>
            </button>
            {!isAuth && <button className="xl:hidden" aria-label={t('Menu')} aria-expanded={menu} onClick={() => setMenu(!menu)}>☰</button>}
          </div>
        </div>
        {search && !isAuth && (
          <div className="border-t border-line px-4 py-3 md:hidden"><SearchBox autoFocus onDone={() => setSearch(false)} /></div>
        )}
        {menu && !isAuth && <nav className="flex flex-col gap-3 border-t border-line px-4 py-4 xl:hidden">
          {nav.map(([to, label]) => <Link key={to} to={to}>{t(label)}</Link>)}
          <Link to="/wishlist">{t('Wishlist')} ({wishlist.length})</Link>
          <Link to="/compare">{t('Compare')} ({compare.length})</Link>
          {user?.role === 'admin' && <Link to="/admin">{t('Admin panel')}</Link>}
          <Link to="/signin">{t('Sign in')}</Link>
          <div className="pt-1 lg:hidden"><LangToggle /></div>
        </nav>}
      </header>
      <main id="main" className="flex-1"><div key={loc.pathname} className="page-in"><Outlet /></div></main>
      <footer className="mt-24 border-t border-line bg-tile/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="text-xl font-black" dir="ltr">BENCH<span className="text-accent">.</span></p>
            <p className="mt-2 max-w-xs text-sm text-mute">{t('Desk setup gear. Keyboards, mice, headsets and everything on the desk.')}</p>
            <p className="mt-4 text-xs text-mute">{t('Prices include {r}% VAT · Delivered across Egypt', { r: vatRate ?? DEFAULT_VAT_RATE })}</p>
          </div>
          <div className="text-sm"><p className="font-semibold">{t('Shop')}</p><ul className="mt-2 space-y-1 text-mute"><li><Link to="/shop">{t('All products')}</Link></li>{[['keyboards', 'Keyboards'], ['chairs', 'Chairs'], ['lighting', 'Desk lighting'], ['decor', 'Decor']].filter(([slug]) => !listed || listed.has(slug)).map(([slug, label]) => <li key={slug}><Link to={'/shop?category=' + slug}>{t(label)}</Link></li>)}</ul></div>
          <div className="text-sm"><p className="font-semibold">{t('Help')}</p><ul className="mt-2 space-y-1 text-mute"><li><Link to="/faq">{t('FAQ')}</Link></li><li><Link to="/shipping-returns">{t('Shipping and returns')}</Link></li><li><Link to="/contact">{t('Contact')}</Link></li><li><Link to="/track">{t('Track an order')}</Link></li><li><Link to="/about">{t('About BENCH')}</Link></li></ul></div>
          <div className="text-sm"><p className="font-semibold">{t('Account')}</p><ul className="mt-2 space-y-1 text-mute"><li><Link to="/account">{t('Your account')}</Link></li><li><Link to="/wishlist">{t('Wishlist')}</Link></li><li><Link to="/compare">{t('Compare')}</Link></li><li><Link to="/signin">{t('Sign in')}</Link></li></ul></div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-3 px-4 py-6 text-sm text-mute sm:flex-row sm:gap-4 sm:px-6">
            <p>{t('© 2026 BENCH. All rights reserved.')}</p>
            <div className="flex items-center gap-3">
                <a href="https://github.com/mohamedkhaledcs" target="_blank" rel="noopener noreferrer" aria-label="Mohamed Khaled on GitHub" className="social text-ink hover:text-accent">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" /></svg>
                </a>
                <a href="https://www.linkedin.com/in/mohamedkhaledcs/" target="_blank" rel="noopener noreferrer" aria-label="Mohamed Khaled on LinkedIn" className="social text-ink hover:text-accent">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6.5 0h3.83v1.64h.05a4.2 4.2 0 0 1 3.78-2.08c4.04 0 4.79 2.66 4.79 6.12V21h-4v-5.35c0-1.28-.02-2.92-1.78-2.92-1.78 0-2.05 1.39-2.05 2.83V21h-4V9Z" /></svg>
                </a>
                <a href="https://www.instagram.com/mohamedkhaledcs/" target="_blank" rel="noopener noreferrer" aria-label="Mohamed Khaled on Instagram" className="social text-ink hover:text-accent">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" /></svg>
                </a>
            </div>
          </div>
        </div>
      </footer>
      <CartDrawer />
    </div>
  )
}
export { shippingFor }
