import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { listBrands, listCategories, listMenuCategories, listProducts, suggestQuery, sharedVatRate, DEFAULT_VAT_RATE } from '../api'
import type { Product } from '../types'
import { CardSkeleton, Grid, ProductCard } from '../ui'
import { useI18n } from '../i18n'
import { useTitle } from '../motion'

export default function Shop() {
  useTitle('Shop')
  const { t } = useI18n()
  const [sp, setSp] = useSearchParams()
  const [items, setItems] = useState<Product[] | null>(null)
  const [cats, setCats] = useState<{ slug: string; name: string; count: number }[]>([])
  const [brands, setBrands] = useState<string[]>([])
  const [show, setShow] = useState(false)
  const category = sp.get('category') || undefined, brand = sp.get('brand') || undefined, q = sp.get('q') || undefined
  const inStock = sp.get('stock') === '1', max = sp.get('max') ? Number(sp.get('max')) : undefined, min = sp.get('min') ? Number(sp.get('min')) : undefined, sort = sp.get('sort') || ''
  const per = 24
  const rawPage = Math.max(1, Number(sp.get('page') || 1) || 1)
  useEffect(() => {
    Promise.all([listMenuCategories(), listCategories()]).then(([menu, all]) => {
      // A shelf under the menu minimum is not offered as a category, but if someone is
      // already on that category page it stays in the list so the filter is not a dead end.
      const here = all.find((c) => c.slug === category)
      setCats(here && !menu.some((c) => c.slug === here.slug) ? [here, ...menu] : menu)
    })
    listBrands().then(setBrands)
  }, [category])
  useEffect(() => { setItems(null); let live = true; listProducts({ category, brand, q, inStock, min, max, sort }).then((r) => live && setItems(r)); return () => { live = false } }, [category, brand, q, inStock, min, max, sort])
  const set = (k: string, v?: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }) }
  const go = (n: number) => { set('page', n > 1 ? String(n) : undefined); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const total = items ? items.length : 0
  const pages = Math.max(1, Math.ceil(total / per))
  const page = Math.min(rawPage, pages)
  const shown = items ? items.slice((page - 1) * per, page * per) : null
  const marks: (number | 'gap')[] = []
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) marks.push(n)
    else if (marks[marks.length - 1] !== 'gap') marks.push('gap')
  }
  const band = min || max ? String(min ?? 0) + '-' + String(max ?? '') : ''
  const title = q ? t('Results for "{q}"', { q }) : t(cats.find((c) => c.slug === category)?.name ?? 'All products')
  const hint = q ? suggestQuery(q) : null
  const Filters = (
    <div className="space-y-7 text-sm">
      <div><p className="label">{t('Category')}</p><ul className="space-y-1.5">
        <li><button onClick={() => set('category')} className={!category ? 'font-bold' : 'text-mute hover:text-ink'}>{t('All')}</button></li>
        {cats.map((c) => <li key={c.slug}><button onClick={() => set('category', c.slug)} className={category === c.slug ? 'font-bold' : 'text-mute hover:text-ink'}>{t(c.name)} <span className="text-xs">({c.count})</span></button></li>)}</ul></div>
      <div><p className="label">{t('Brand')}</p><select className="input" value={brand ?? ''} onChange={(e) => set('brand', e.target.value)}><option value="">{t('All brands')}</option>{brands.map((b) => <option key={b}>{b}</option>)}</select></div>
      <div><p className="label">{t('Price band')}</p><select className="input" value={band} onChange={(e) => {
        const v = e.target.value
        const n = new URLSearchParams(sp)
        n.delete('min'); n.delete('max')
        if (v) { const parts = v.split('-'); if (parts[0]) n.set('min', parts[0]); if (parts[1]) n.set('max', parts[1]) }
        setSp(n, { replace: true })
      }}>
        <option value="">{t('Any price')}</option>
        <option value="0-500">{t('Under EGP 500')}</option>
        <option value="500-2000">{t('EGP 500 to 2,000')}</option>
        <option value="2000-10000">{t('EGP 2,000 to 10,000')}</option>
        <option value="10000-30000">{t('EGP 10,000 to 30,000')}</option>
        <option value="30000-">{t('Above EGP 30,000')}</option>
      </select></div>
      <label className="flex items-center gap-2"><input type="checkbox" checked={inStock} onChange={(e) => set('stock', e.target.checked ? '1' : undefined)} /> {t('In stock only')}</label>
    </div>
  )
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl font-black tracking-tight">{title}</h1><p className="mt-1 text-sm text-mute">{items ? t(items.length === 1 ? '{n} product' : '{n} products', { n: items.length }) : t('Loading')} · {items && sharedVatRate(items) === null ? t('prices include VAT') : t('prices include {r}% VAT', { r: (items ? sharedVatRate(items) : DEFAULT_VAT_RATE) ?? DEFAULT_VAT_RATE })}</p>
          {items && total > per && <p className="mt-1 text-xs text-mute">{t('Showing {a} to {b} of {n}', { a: (page - 1) * per + 1, b: Math.min(page * per, total), n: total })}</p>}
          {q && <button onClick={() => set('q')} className="mt-2 text-xs font-semibold underline text-mute hover:text-ink">{t('Clear search')}</button>}</div>
        <div className="flex gap-2">
          <button className="btn-ghost lg:hidden" onClick={() => setShow(!show)}>{t('Filters')}</button>
          <select className="input !w-auto" value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort"><option value="">{t('Featured')}</option><option value="price-asc">{t('Price, low to high')}</option><option value="price-desc">{t('Price, high to low')}</option></select>
        </div>
      </div>
      {show && <div className="mt-6 rounded-2xl border border-line bg-card/60 p-5 lg:hidden">{Filters}</div>}
      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">{Filters}</aside>
        <div>
          {items && items.length === 0 ? (
            <div className="py-20 text-center">
              <p className="text-lg font-bold">{q ? t('No products match "{q}".', { q }) : t('Nothing matches those filters.')}</p>
              <p className="mt-2 text-sm text-mute">{t('Try a broader search or clear the filters and start again.')}</p>
              {hint && <button onClick={() => set('q', hint)} className="btn-ghost mt-5 text-sm">{t('Did you mean "{q}"?', { q: hint })}</button>}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {[...cats].sort((a, b) => b.count - a.count).slice(0, 4).map((c) => (
                  <button key={c.slug} onClick={() => set('category', c.slug)} className="rounded-full border border-line px-3.5 py-2 text-sm hover:border-ink">{t(c.name)}</button>
                ))}
              </div>
              <button onClick={() => setSp(new URLSearchParams(), { replace: true })} className="btn-ghost mt-6">{t('Clear filters')}</button>
            </div>
          )
            : <Grid>{shown ? shown.map((p) => <ProductCard key={p.id} p={p} />) : Array.from({ length: 12 }, (_, i) => <CardSkeleton key={i} />)}</Grid>}
          {shown && pages > 1 && (
            <nav aria-label={t('Pagination')} className="mt-12 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              <button onClick={() => go(page - 1)} disabled={page === 1} className="btn-ghost !px-3 !py-2 text-sm disabled:opacity-40 sm:!px-4">{t('Previous')}</button>
              {marks.map((m, i) => m === 'gap'
                ? <span key={'gap' + i} className="px-1 text-sm text-mute">...</span>
                : <button key={m} onClick={() => go(m)} aria-current={m === page ? 'page' : undefined} className={(m === page ? 'btn' : 'btn-ghost') + ' !px-3 !py-2 text-sm sm:!px-4'}>{m}</button>)}
              <button onClick={() => go(page + 1)} disabled={page === pages} className="btn-ghost !px-3 !py-2 text-sm disabled:opacity-40 sm:!px-4">{t('Next')}</button>
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}
