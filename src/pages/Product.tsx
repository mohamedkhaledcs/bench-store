import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BUNDLE_PERCENT, categoriesSync, deleteReview, getProduct, listProducts, ratingOf, reviewsFor, saveReview, similarCategories, unitPrice, variantImages, variantOf, vatRateOf } from '../api'
import { useAuth } from '../auth'
import { egp, useCart } from '../cart'
import type { Product, Review } from '../types'
import { CardSkeleton, CompareButton, Grid, Price, ProductCard, Stars, WishButton } from '../ui'
import { useI18n } from '../i18n'
import { useTitle } from '../motion'
import { Req } from '../ui'
import { arabicSpecs, blurbAr } from '../specs-ar'

export default function ProductPage() {
  const { slug = '' } = useParams()
  const { t, lang } = useI18n()
  const [p, setP] = useState<Product | null | undefined>(undefined)
  const [rel, setRel] = useState<Product[]>([])
  const [sim, setSim] = useState<Product[]>([])
  const [simCats, setSimCats] = useState<string[]>([])
  const [img, setImg] = useState(0)
  const [variant, setVariant] = useState<string | undefined>()
  const [qty, setQty] = useState(1)
  useTitle(p ? p.name : 'Product')
  const { add } = useCart()
  const [rating, setRating] = useState({ avg: 0, count: 0 })
  useEffect(() => {
    setP(undefined); setImg(0); setQty(1); setRating({ avg: 0, count: 0 })
    getProduct(slug).then(async (r) => {
      setP(r); setVariant(r?.variants.find((v) => !v.soldOut)?.label)
      if (!r) return
      setRating(ratingOf(r.id))
      const same = await listProducts({ category: r.category })
      setRel(same.filter((y) => y.id !== r.id).slice(0, 4))
      const near = (similarCategories[r.category] ?? []).slice(0, 2)
      setSimCats(near)
      const rows = await Promise.all(near.map((c) => listProducts({ category: c })))
      const merged: Product[] = []
      const seen = new Set<string>([r.id])
      rows.flat().forEach((y) => { if (!seen.has(y.id)) { seen.add(y.id); merged.push(y) } })
      setSim(merged.slice(0, 4))
    })
  }, [slug])
  if (p === undefined) return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 md:grid-cols-2"><div className="skeleton aspect-square" /><div className="space-y-4"><div className="skeleton h-4 w-24" /><div className="skeleton h-10 w-3/4" /><div className="skeleton h-8 w-40" /><div className="skeleton h-24" /><div className="skeleton h-12" /></div></div>)
  if (p === null) return <div className="py-32 text-center"><h1 className="text-xl font-bold">{t('Page not found')}</h1><Link to="/shop" className="btn mt-6">{t('Back to the shop')}</Link></div>
  const cur = variantOf(p, variant)
  const price = unitPrice(p, variant)
  const gallery = variantImages(p, variant)
  const specs = cur?.specs && cur.specs.length > 0 ? cur.specs : p.specs
  const unavailable = !p.inStock || !!cur?.soldOut
  const swatches = p.variants.some((v) => !!v.color)
  const pickVariant = (label: string) => { setVariant(label); setImg(0) }
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <p className="text-sm text-mute"><Link to="/shop" className="hover:text-ink">{t('Shop')}</Link> / <Link to={`/shop?category=${p.category}`} className="hover:text-ink">{t(categoriesSync().find((c) => c.slug === p.category)?.name ?? p.category)}</Link></p>
      <div className="mt-6 grid gap-10 md:grid-cols-2 lg:gap-16">
        <div>
          <div className="product-media aspect-square overflow-hidden rounded-3xl bg-tile"><img src={gallery[img] ?? gallery[0]} alt={p.brand + ' ' + p.name} className="hero-img h-full w-full object-cover" /></div>
          {gallery.length > 1 && <div className="mt-3 grid grid-cols-4 gap-3">{gallery.map((s, i) => (
            <button key={s} onClick={() => setImg(i)} aria-label={`${i + 1}`} className={'product-media aspect-square overflow-hidden rounded-xl bg-tile ring-2 transition ' + (i === img ? 'ring-ink' : 'ring-transparent hover:ring-line')}><img src={s} alt="" className="h-full w-full object-cover" /></button>))}</div>}
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-accent" dir="ltr">{p.brand}</p>
          <h1 className="mt-2 text-4xl font-black leading-tight tracking-tight" dir="ltr">{p.name}</h1>
          <div className="mt-4 flex items-baseline gap-3" aria-live="polite"><Price value={price} className="text-3xl font-bold" /><span className="text-sm text-mute">{t('incl. {r}% VAT', { r: vatRateOf(p) })}</span></div>
          <p className={'mt-2 flex items-center gap-2 text-sm font-semibold ' + (unavailable ? 'text-accent' : 'text-ok')}><span className={'h-2 w-2 rounded-full ' + (unavailable ? 'bg-accent' : 'bg-ok')} />{unavailable ? t('Sold out') : t('In stock')}</p>
          {rating.count > 0 && <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-sm text-mute transition hover:text-ink"><Stars value={rating.avg} size={14} /><span className="underline">{t(rating.count === 1 ? '{n} review' : '{n} reviews', { n: rating.count })}</span></a>}
          <p className="mt-5 text-mute">{lang === 'ar' ? blurbAr(p, t(categoriesSync().find((c) => c.slug === p.category)?.name ?? p.category)) : p.blurb}</p>
          {p.variants.length > 0 && (swatches
            ? <div className="mt-6">
                <p className="label">{t('Colour')}: <span className="text-ink" dir="ltr">{variant}</span></p>
                <div className="flex flex-wrap items-center gap-3" role="radiogroup" aria-label={t('Colour')}>
                  {p.variants.map((v) => {
                    const on = v.label === variant
                    return (
                      <button key={v.label} type="button" role="radio" aria-checked={on} aria-label={v.label} title={v.label}
                        onClick={() => pickVariant(v.label)}
                        className={'relative h-10 w-10 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.14)] ring-2 ring-offset-2 ring-offset-paper transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink ' + (on ? 'ring-ink' : 'ring-line hover:ring-ink') + (v.soldOut ? ' opacity-40' : '')}
                        style={{ background: v.color }} />
                    )
                  })}
                </div>
              </div>
            : <div className="mt-6"><p className="label">{variant}</p><div className="flex flex-wrap gap-2">{p.variants.map((v) => (
                <button key={v.label} onClick={() => pickVariant(v.label)} dir="ltr" className={'rounded-full border px-4 py-2 text-sm font-medium transition ' + (v.label === variant ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink') + (v.soldOut ? ' line-through opacity-50' : '')}>{v.label}{v.soldOut && <span className="ms-1 text-[10px] no-underline">({t('Sold out')})</span>}</button>))}</div></div>
          )}
          <div className="mt-6 flex gap-3">
            <div className="flex items-center rounded-full border border-line"><button className="px-4 py-3" onClick={() => setQty(Math.max(1, qty - 1))} aria-label={t('Decrease')}>-</button><span className="w-6 text-center tabular-nums">{qty}</span><button className="px-4 py-3" onClick={() => setQty(Math.min(9, qty + 1))} aria-label={t('Increase')}>+</button></div>
            <button className="btn flex-1" disabled={!!unavailable} onClick={() => add(p.id, variant, qty)}>{unavailable ? t('Sold out') : t('Add to cart')}</button>
          </div>
          <div className="mt-3 flex items-center gap-3 text-sm text-mute">
            <WishButton p={p} className="!h-11 !w-11" />
            <CompareButton p={p} className="!h-11 !w-11" />
            <span>{t('Save it, or line it up against another product')}</span>
          </div>
          <ul className="mt-8 grid gap-2 border-t border-line pt-6 text-sm">
            {lang === 'ar'
              ? arabicSpecs(p, t(categoriesSync().find((c) => c.slug === p.category)?.name ?? p.category)).map((r) => (
                  <li key={r.label} className="flex gap-2"><span className="text-accent">+</span><span className="text-mute">{r.label}:</span><span dir={r.label === 'الماركة' ? 'ltr' : undefined}>{r.value}</span></li>
                ))
              : specs.map((s) => <li key={s} className="flex gap-2"><span className="text-accent">+</span>{s}</li>)}
          </ul>
          <div className="mt-6 rounded-2xl bg-tile p-4 text-sm"><p className="font-semibold">{t('Delivery')}</p><p className="text-mute">{t('Free over EGP 3,000. Cairo and Giza next day, other governorates 2 to 4 days. 14-day returns on unused items.')}</p></div>
        </div>
      </div>
      <ReviewBlock p={p} onChanged={() => setRating(ratingOf(p.id))} />
      {rel.length > 0 && <section className="mt-20"><h2 className="mb-6 text-2xl font-black tracking-tight">{t('More in this category')}</h2><Grid>{rel.map((r) => <ProductCard key={r.id} p={r} />)}{rel.length === 0 && <CardSkeleton />}</Grid></section>}
      {sim.length > 0 && <section className="mt-16"><h2 className="mb-6 text-2xl font-black tracking-tight">{t('Goes with this')}</h2>
        {sim[0] && <BundleCard p={p} partner={sim[0]} />}<p className="-mt-4 mb-6 text-sm text-mute">{simCats.map((c) => t(c.replace('-', ' ').replace(/\b\w/g, (m) => m.toUpperCase()))).join(' · ')}</p><Grid>{sim.map((r) => <ProductCard key={r.id} p={r} />)}</Grid></section>}
    </div>
  )
}

function ReviewBlock({ p, onChanged }: { p: Product; onChanged: () => void }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const [rows, setRows] = useState<Review[]>(() => reviewsFor(p.id))
  const mine = user ? rows.find((r) => r.email.toLowerCase() === user.email.toLowerCase()) : undefined
  const [rating, setRating] = useState(mine?.rating ?? 0)
  const [title, setTitle] = useState(mine?.title ?? '')
  const [body, setBody] = useState(mine?.body ?? '')
  const [err, setErr] = useState('')
  const [flash, setFlash] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const next = reviewsFor(p.id)
    setRows(next)
    const own = user ? next.find((r) => r.email.toLowerCase() === user.email.toLowerCase()) : undefined
    setRating(own?.rating ?? 0); setTitle(own?.title ?? ''); setBody(own?.body ?? ''); setErr(''); setFlash('')
  }, [p.id, user])
  const avg = rows.length ? rows.reduce((a, r) => a + r.rating, 0) / rows.length : 0
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: rows.filter((r) => r.rating === n).length }))
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setBusy(true); setErr(''); setFlash('')
    try {
      await saveReview({ productId: p.id, email: user.email, name: user.name, rating, title, body })
      setRows(reviewsFor(p.id)); onChanged(); setFlash(t('Thanks, your review is saved.'))
    } catch (e2) { setErr(t((e2 as Error).message)) } finally { setBusy(false) }
  }
  const remove = async () => {
    if (!user || !mine) return
    setBusy(true); setErr(''); setFlash('')
    try { await deleteReview(mine.id, user.email); setRows(reviewsFor(p.id)); onChanged(); setRating(0); setTitle(''); setBody('') }
    finally { setBusy(false) }
  }
  return (
    <section id="reviews" className="mt-20 border-t border-line pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight">{t('Reviews')}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Stars value={avg} size={18} />
            <span className="text-sm text-mute">{rows.length ? t(rows.length === 1 ? '{n} review' : '{n} reviews', { n: rows.length }) : t('No reviews yet')}</span>
          </div>
        </div>
        <a href="#write-review" className="btn-ghost">{t('Write a review')}</a>
      </div>
      <div className="mt-8 grid gap-10 lg:grid-cols-[260px_1fr]">
        <div className="h-fit rounded-2xl bg-tile p-5">
          <p className="text-4xl font-black tabular-nums">{avg ? avg.toFixed(1) : '0.0'}</p>
          <p className="mt-1 text-xs text-mute">{t('out of 5')}</p>
          <div className="mt-4 space-y-1.5">
            {dist.map(({ n, c }) => (
              <div key={n} className="flex items-center gap-2 text-xs text-mute">
                <span className="w-3 tabular-nums">{n}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper"><span className="block h-full rounded-full bg-accent" style={{ width: (rows.length ? (c / rows.length) * 100 : 0) + '%' }} /></span>
                <span className="w-6 text-end tabular-nums">{c}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          {rows.length === 0
            ? <p className="text-sm text-mute">{t('Be the first to review this product.')}</p>
            : <ul className="divide-y divide-line border-y border-line">
                {rows.map((r) => (
                  <li key={r.id} className="py-5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Stars value={r.rating} size={13} />
                      <p className="font-semibold">{r.title || t('Review')}</p>
                      <p className="text-xs text-mute">{r.name} · {new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    </div>
                    <p className="mt-2 text-sm text-mute">{r.body}</p>
                  </li>
                ))}
              </ul>}
          <div id="write-review" className="mt-8 rounded-3xl border border-line bg-card/60 p-6">
            {!user ? (
              <>
                <p className="font-semibold">{t('Sign in to write a review')}</p>
                <p className="mt-1 text-sm text-mute">{t('Reviews are tied to your account, the same way your orders are.')}</p>
                <Link to="/signin" className="btn mt-4">{t('Sign in')}</Link>
              </>
            ) : (
              <form onSubmit={submit}>
                <p className="font-semibold">{mine ? t('Update your review') : t('Write a review')}</p>
                <p className="label mt-4" id="rating-label">{t('Your rating')}<Req /></p>
                <div className="flex items-center gap-1.5" role="radiogroup" aria-labelledby="rating-label">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" onClick={() => setRating(n)} aria-label={t('{n} stars', { n })} aria-pressed={rating === n}
                      className={'text-3xl leading-none transition ' + (n <= rating ? 'text-accent' : 'text-line hover:text-mute')}>★</button>
                  ))}
                </div>
                <input className="input mt-4" placeholder={t('Review title')} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
                <label className="label mt-4 block" htmlFor="review-body">{t('Your review')}<Req /></label>
                <textarea id="review-body" className="input min-h-28" placeholder={t('What did you think of it?')} value={body} onChange={(e) => setBody(e.target.value)} maxLength={900} required aria-required="true" />
                {err && <p className="mt-2 text-sm font-semibold text-accent" role="alert">{err}</p>}
                {flash && <p className="mt-2 text-sm font-semibold text-ok" role="status">{flash}</p>}
                <div className="mt-4 flex flex-wrap gap-3">
                  <button className="btn" disabled={busy}>{busy ? t('Saving...') : mine ? t('Update review') : t('Post review')}</button>
                  {mine && <button type="button" onClick={remove} className="btn-ghost" disabled={busy}>{t('Delete review')}</button>}
                </div>
                <p className="mt-3 text-xs text-mute">{t('Reviews are kept in this browser for the demo.')}</p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function BundleCard({ p, partner }: { p: Product; partner: Product }) {
  const { t } = useI18n()
  const { addBundle } = useCart()
  const off = Math.round(Math.min(p.price, partner.price) * BUNDLE_PERCENT / 100)
  const pair = p.price + partner.price - off
  return (
    <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl bg-tile p-4">
      <div className="flex items-center gap-2">
        <img src={p.images[0]} alt="" className="h-14 w-14 rounded-xl bg-paper object-cover" loading="lazy" width={800} height={800} />
        <span className="text-mute">+</span>
        <img src={partner.images[0]} alt="" className="h-14 w-14 rounded-xl bg-paper object-cover" loading="lazy" width={800} height={800} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{t('Buy both and save {n}%', { n: BUNDLE_PERCENT })}</p>
        <p className="text-sm text-mute">{t('The pair for {x}', { x: egp(pair) })} <span className="ms-2 line-through">{egp(p.price + partner.price)}</span></p>
      </div>
      <button className="btn !py-2" onClick={() => addBundle(p.id, partner.id)}>{t('Add both to cart')}</button>
    </div>
  )
}
