import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { featured, bestsellers, listMenuCategories, allProductsSync, catalogueVatRate, DEFAULT_VAT_RATE } from '../api'
import type { Product } from '../types'
import { CardSkeleton, Grid, ProductCard } from '../ui'
import { Reveal, useTitle } from '../motion'
import { useI18n } from '../i18n'

export default function Home() {
  useTitle('Everything for your setup')
  const { t, lang } = useI18n()
  const [items, setItems] = useState<Product[] | null>(null)
  const [top, setTop] = useState<Product[] | null>(null)
  const [cats, setCats] = useState<{ slug: string; name: string; count: number }[]>([])
  const all = allProductsSync()
  const vat = catalogueVatRate() ?? DEFAULT_VAT_RATE
  const total = all.length
  const low = Math.min(...all.map((p) => p.price)).toLocaleString('en-US')
  const high = Math.max(...all.map((p) => p.price)).toLocaleString('en-US')
  useEffect(() => { featured().then(setItems); bestsellers().then(setTop); listMenuCategories().then(setCats) }, [])
  return (
    <>
      <Reveal><section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 md:pt-16">
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">{t('Desk setup gear')}</p>
            {lang === 'ar' ? (
            <h1 dir="rtl" style={{ lineHeight: 1.45 }} className="mt-3 flex flex-col items-start gap-y-1 text-5xl font-black sm:text-6xl md:text-7xl">
              <span className="whitespace-nowrap">كل اللي محتاجه</span>
              <span className="whitespace-nowrap">للـ<span dir="ltr" style={{ display: 'inline-block', fontFamily: "'Inter Variable', system-ui, sans-serif", unicodeBidi: 'isolate', marginInlineEnd: '0.3em' }}>Setup</span></span>
              <span className="whitespace-nowrap">في مكان واحد</span>
            </h1>
          ) : (
            <h1 className="mt-3 text-5xl font-black leading-[0.95] tracking-tight sm:text-6xl md:text-7xl">{t('Everything for your setup, in one place')}</h1>
          )}
            <p className="mt-5 max-w-md text-mute">{t('{n} products across {c} categories, from an EGP {low} plant pot to an EGP {high} sit/stand desk. Real prices from Egyptian retailers, VAT included, delivered across Egypt.', { n: total, c: cats.length || 26, low: low, high: high })}</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link to="/shop" className="btn">{t('Shop everything')}</Link><Link to="/shop?category=keyboards" className="btn-ghost">{t('Keyboards')}</Link></div>
          </div>
          <div className="hero-stage mt-4 w-full max-w-[520px] lg:mt-0 lg:ms-auto">
            <div className="hero-glow" aria-hidden="true" />
            <div className="grid grid-cols-2 items-start gap-3 sm:gap-4 lg:relative lg:block lg:h-[440px]">
              <div className="hero-card col-span-2 aspect-square lg:absolute lg:right-0 lg:top-0 lg:w-[63%]">
                <img src="/img/steelseries-apex-pro-tkl-gen-3-1.webp" alt={t('Mechanical keyboard with backlight')} loading="eager" decoding="async" />
              </div>
              <div className="hero-card hero-float aspect-square lg:absolute lg:left-0 lg:top-[30%] lg:w-[43%]" style={{ ['--tilt' as string]: '-2deg', animationDelay: '-2.5s' } as CSSProperties}>
                <img src="/img/steelseries-arctis-nova-7-wireless-gen-2-1.webp" alt={t('Wireless gaming headset')} loading="eager" decoding="async" />
              </div>
              <div className="hero-card hero-float aspect-square lg:absolute lg:bottom-[1%] lg:right-[4%] lg:w-[40%]" style={{ ['--tilt' as string]: '2deg', animationDelay: '-5.5s' } as CSSProperties}>
                <img src="/img/logitech-g502-x-plus-lightspeed-1.webp" alt={t('Wireless gaming mouse')} loading="eager" decoding="async" />
              </div>
            </div>
          </div>
        </div>
      </section></Reveal>
      <Reveal><section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-card/50 p-4 text-sm sm:grid-cols-4">
          {[['Free delivery', 'On orders over EGP 3,000'], ['Next-day Cairo and Giza', 'Order before 4 PM'], ['14-day returns', 'Unused, in the box'], ['VAT included', '{r}% on every price']].map(([a, b]) => <div key={a}><p className="font-semibold">{t(a)}</p><p className="text-mute">{t(b, { r: vat })}</p></div>)}
        </div>
      </section></Reveal>
      <Reveal><section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <h2 className="text-2xl font-black tracking-tight">{t('Shop by category')}</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {cats.map((c) => (
            <Link key={c.slug} to={`/shop?category=${c.slug}`} className="tile-lift group rounded-2xl bg-tile p-5 hover:bg-ink hover:text-paper">
              <p className="font-bold">{t(c.name)}</p><p className="text-sm text-mute group-hover:text-paper/70">{t(c.count === 1 ? '{n} product' : '{n} products', { n: c.count })}</p>
            </Link>))}
        </div>
      </section></Reveal>
      <Reveal><section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between"><div><h2 className="text-2xl font-black tracking-tight">{t('Most bought')}</h2><p className="mt-1 text-sm text-mute">{t('The desk items that leave the shelves fastest.')}</p></div><Link to="/shop" className="text-sm font-semibold underline">{t('View all')}</Link></div>
        <Grid>{top ? top.map((p) => <ProductCard key={p.id} p={p} />) : Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}</Grid>
      </section></Reveal>
      <Reveal><section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between"><h2 className="text-2xl font-black tracking-tight">{t('Staff picks')}</h2><Link to="/shop" className="text-sm font-semibold underline">{t('View all')}</Link></div>
        <Grid>{items ? items.map((p) => <ProductCard key={p.id} p={p} />) : Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}</Grid>
      </section></Reveal>
    </>
  )
}
