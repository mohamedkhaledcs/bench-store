import { Link } from 'react-router-dom'
import { productSync } from '../api'
import { egp, useCart } from '../cart'
import { useSaved } from '../saved'
import { Price } from '../ui'
import { useI18n } from '../i18n'
import { useTitle } from '../motion'
import type { Product } from '../types'

const ROWS: [string, (p: Product) => string][] = [
  ['Brand', (p) => p.brand],
  ['Category', (p) => p.category.replace('-', ' ')],
  ['Price', (p) => egp(p.price)],
  ['Availability', (p) => (p.inStock ? 'In stock' : 'Sold out')],
]

export default function ComparePage() {
  useTitle('Compare')
  const { t } = useI18n()
  const { compare, toggleCompare, clearCompare } = useSaved()
  const { add } = useCart()
  const items = compare.map((id) => productSync(id)).filter(Boolean) as Product[]
  const specKeys = [...new Set(items.flatMap((p) => p.specs))]

  if (items.length < 2) {
    return (
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <h1 className="text-4xl font-black tracking-tight">{t('Compare')}</h1>
        <p className="mt-1 text-sm text-mute">{items.length === 0 ? t('Nothing selected yet') : t('One product selected')}</p>
        <div className="mt-16 rounded-3xl border border-line bg-card/60 px-8 py-20 text-center">
          <p className="text-lg font-semibold">{t('Pick two products to compare')}</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-mute">{t('Use the compare button on any product card, then come back here for the specs side by side. You can line up to three.')}</p>
          <Link to="/shop" className="btn mt-6">{t('Browse the shop')}</Link>
          {items.length === 1 && (
            <div className="mx-auto mt-10 flex max-w-sm items-center gap-4 rounded-2xl border border-line bg-paper p-4 text-left">
              <img src={items[0].images[0]} alt="" className="h-16 w-16 rounded-xl bg-tile object-cover" />
              <div className="min-w-0 flex-1"><p className="truncate font-medium">{items[0].name}</p><p className="text-xs text-mute">{items[0].brand}</p></div>
              <button onClick={() => toggleCompare(items[0].id)} className="text-xs text-mute underline">{t('Remove')}</button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-4xl font-black tracking-tight">{t('Compare')}</h1><p className="mt-1 text-sm text-mute">{t('{n} products side by side', { n: items.length })}</p></div>
        <button onClick={clearCompare} className="btn-ghost !py-2">{t('Clear')}</button>
      </div>
      <div className="mt-8 space-y-4 md:hidden">
        {items.map((p) => (
          <div key={p.id} className="rounded-2xl border border-line bg-card/60 p-4">
            <div className="flex gap-3">
              <img src={p.images[0]} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-tile object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-mute">{p.brand}</p>
                <Link to={`/product/${p.slug}`} className="font-semibold">{p.name}</Link>
                <p className="mt-1 font-bold tabular-nums">{egp(p.price)}</p>
                <p className="text-xs text-mute">{p.inStock ? 'In stock' : 'Sold out'} · {p.category.replace('-', ' ')}</p>
              </div>
            </div>
            <ul className="mt-3 space-y-1 text-sm">
              {p.specs.map((sp) => <li key={sp} className="flex gap-2"><span className="text-accent">+</span>{sp}</li>)}
            </ul>
            <div className="mt-3 flex items-center gap-3">
              <button className="btn !px-4 !py-2 !text-xs" onClick={() => add(p.id, p.variants.find((v) => !v.soldOut)?.label, 1)} disabled={!p.inStock}>{p.inStock ? t('Add to cart') : t('Sold out')}</button>
              <button onClick={() => toggleCompare(p.id)} className="text-xs text-mute underline">{t('Remove')}</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-40 border-b border-line p-3 text-left align-bottom text-xs font-semibold uppercase tracking-wide text-mute">{t('Product')}</th>
              {items.map((p) => (
                <th key={p.id} className="border-b border-line p-3 text-left align-bottom">
                  <Link to={`/product/${p.slug}`} className="block">
                    <img src={p.images[0]} alt="" className="aspect-square w-full max-w-[220px] rounded-2xl bg-tile object-cover" />
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-mute">{p.brand}</p>
                    <p className="text-[15px] font-semibold hover:text-accent">{p.name}</p>
                  </Link>
                  <div className="mt-3 flex items-center gap-2">
                    <button className="btn !px-4 !py-2 !text-xs" onClick={() => add(p.id, p.variants.find((v) => !v.soldOut)?.label, 1)} disabled={!p.inStock}>{p.inStock ? t('Add to cart') : t('Sold out')}</button>
                    <button onClick={() => toggleCompare(p.id)} aria-label={`Remove ${p.name}`} className="text-xs text-mute underline hover:text-ink">{t('Remove')}</button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, get]) => (
              <tr key={label} className="align-top">
                <th className="border-b border-line p-3 text-left text-xs font-semibold uppercase tracking-wide text-mute">{label}</th>
                {items.map((p) => <td key={p.id} className="border-b border-line p-3">{t(label) === t('Price') ? <Price value={p.price} className="font-semibold" /> : get(p)}</td>)}
              </tr>
            ))}
            <tr className="align-top">
              <th className="border-b border-line p-3 text-left text-xs font-semibold uppercase tracking-wide text-mute">{t('In short')}</th>
              {items.map((p) => <td key={p.id} className="border-b border-line p-3 text-mute">{p.blurb}</td>)}
            </tr>
            {specKeys.map((key) => (
              <tr key={key} className="align-top">
                <th className="border-b border-line p-3 text-left text-xs font-semibold uppercase tracking-wide text-mute">{key}</th>
                {items.map((p) => (
                  <td key={p.id} className={'border-b border-line p-3 ' + (p.specs.includes(key) ? 'font-medium' : 'text-mute')}>{p.specs.includes(key) ? t('Yes') : t('No')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
