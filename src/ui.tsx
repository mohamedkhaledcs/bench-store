import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from './types'
import { egp } from './cart'
import { ratingOf } from './api'
import { useSaved } from './saved'
import { useI18n } from './i18n'

export function Price({ value, className = '' }: { value: number; className?: string }) {
  return <span className={'tabular-nums ' + className}>{egp(value)}</span>
}

export function HeartIcon({ filled = false, className = 'h-4 w-4' }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7-4.35-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5c0 5.15-7 9.5-7 9.5Z" />
    </svg>
  )
}

export function CompareIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <rect x="3" y="5" width="7.5" height="14" rx="1.6" />
      <rect x="13.5" y="9" width="7.5" height="10" rx="1.6" opacity="0.5" />
    </svg>
  )
}

export function WishButton({ p, className = '' }: { p: Product; className?: string }) {
  const { toggleWish, inWish } = useSaved()
  const { t } = useI18n()
  const on = inWish(p.id)
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWish(p.id) }}
      aria-label={on ? t('Remove {name} from wishlist', { name: p.name }) : t('Save {name} to wishlist', { name: p.name })}
      aria-pressed={on}
      className={'grid h-9 w-9 place-items-center rounded-full border bg-paper/90 backdrop-blur transition hover:border-ink ' + (on ? 'border-accent text-accent' : 'border-line text-ink') + ' ' + className}
    >
      <HeartIcon filled={on} />
    </button>
  )
}

export function CompareButton({ p, className = '' }: { p: Product; className?: string }) {
  const { toggleCompare, inCompare } = useSaved()
  const { t } = useI18n()
  const on = inCompare(p.id)
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleCompare(p.id) }}
      aria-label={on ? t('Remove {name} from the comparison', { name: p.name }) : t('Add {name} to the comparison', { name: p.name })}
      aria-pressed={on}
      className={'grid h-9 w-9 place-items-center rounded-full border bg-paper/90 backdrop-blur transition hover:border-ink ' + (on ? 'border-ink bg-ink text-paper' : 'border-line text-ink') + ' ' + className}
    >
      <CompareIcon />
    </button>
  )
}

function StarRow({ size, className }: { size: number; className: string }) {
  return (
    <span className={'flex gap-[1px] ' + className}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9 2.9-6Z" /></svg>
      ))}
    </span>
  )
}

export function Stars({ value, count, size = 14, className = '', label }: { value: number; count?: number; size?: number; className?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100))
  return (
    <span className={'inline-flex items-center gap-1.5 ' + className}>
      <span className="relative inline-block shrink-0" style={{ width: size * 5 + 4, height: size }} role="img"
        aria-label={label ?? (value.toFixed(1) + ' out of 5' + (count ? ', ' + count + ' reviews' : ''))}>
        <StarRow size={size} className="absolute inset-0 text-line" />
        <span className="absolute inset-0 overflow-hidden" style={{ width: pct + '%' }}><StarRow size={size} className="text-accent" /></span>
      </span>
      {count !== undefined && count > 0 && <span className="whitespace-nowrap text-xs tabular-nums text-mute">{value.toFixed(1)} ({count})</span>}
    </span>
  )
}

const small = (src: string) => src.replace(/\.webp$/, '-400.webp')

export function ProductCard({ p }: { p: Product }) {
  const [hover, setHover] = useState(false)
  const { t } = useI18n()
  const img = hover && p.images[1] ? p.images[1] : p.images[0]
  const rating = ratingOf(p.id)
  return (
    <div className="card-lift group relative" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <Link to={`/product/${p.slug}`} className="block">
        <div className="product-media relative aspect-square overflow-hidden rounded-2xl bg-tile">
          {p.images.map((src, i) => (
            <img key={src} src={src} srcSet={small(src) + ' 400w, ' + src + ' 800w'} sizes="(min-width: 1024px) 300px, (min-width: 768px) 33vw, 50vw"
              width={800} height={800} alt={i === 0 ? p.brand + ' ' + p.name : ''} loading="lazy" decoding="async"
              className={'card-img absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ' + (src === img ? 'opacity-100' : 'opacity-0')} />
          ))}
          {!p.inStock && <span className="absolute start-3 top-3 rounded-full bg-ink px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-paper">{t('Sold out')}</span>}
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-mute" dir="ltr">{p.brand}</p>
            <p className="clamp-3 text-[15px] font-medium leading-snug group-hover:text-accent" dir="ltr">{p.name}</p>
            {rating.count > 0 && <Stars value={rating.avg} count={rating.count} size={12} className="mt-1.5" />}
          </div>
          <Price value={p.price} className={'shrink-0 text-[15px] font-semibold ' + (p.inStock ? '' : 'text-mute')} />
        </div>
      </Link>
      <div className="card-actions absolute end-2.5 top-2.5 flex flex-col gap-2 transition">
        <WishButton p={p} className="!h-10 !w-10" />
        <CompareButton p={p} className="!h-10 !w-10" />
      </div>
    </div>
  )
}

const STATUS_LABEL: Record<string, string> = {
  placed: 'Order placed', packed: 'Packed', shipped: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
}

// Marks a required field for people and for screen readers: the asterisk is decoration,
// the word after it is what a screen reader reads out.
export function Req() {
  const { t } = useI18n()
  return (<><span aria-hidden="true"> *</span><span className="sr-only"> {t('required')}</span></>)
}

export function StatusPill({ status, className = '' }: { status: string; className?: string }) {
  const { t } = useI18n()
  const tone = status === 'delivered' ? 'bg-ok/15 text-ok' : status === 'cancelled' ? 'bg-accent/15 text-accent' : 'bg-ink text-paper'
  return <span className={'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ' + tone + ' ' + className}>{t(STATUS_LABEL[status] ?? status)}</span>
}

export function CardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-square" />
      <div className="mt-3 space-y-2"><div className="skeleton h-3 w-1/4" /><div className="skeleton h-4 w-3/4" /></div>
    </div>
  )
}

export function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">{children}</div>
}
