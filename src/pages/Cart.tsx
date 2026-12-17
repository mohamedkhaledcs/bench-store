import { useState } from 'react'
import { Link } from 'react-router-dom'
import { egp, useCart } from '../cart'
import { computeTotals, productSync, variantImages, unitPrice, FREE_DELIVERY_FROM } from '../api'
import { useI18n } from '../i18n'
import { useTitle } from '../motion'

export function Summary({ city }: { city?: string }) {
  const { t } = useI18n()
  const { lines, promo, bundle } = useCart()
  const money = computeTotals(lines, city ?? '', promo, bundle)
  const known = city !== undefined
  const total = money.subtotal - money.discount + (known ? money.shipping : 0)
  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between"><span>{t('Subtotal')}</span><span className="tabular-nums">{egp(money.subtotal)}</span></div>
      {money.bundleSaving > 0 && <div className="flex justify-between text-ok"><span>{t('Bundle saving')}</span><span className="tabular-nums">-{egp(money.bundleSaving)}</span></div>}
      {money.promoDiscount > 0 && <div className="flex justify-between text-ok"><span>{t('Promo')} {promo}</span><span className="tabular-nums">-{egp(money.promoDiscount)}</span></div>}
      <div className="flex justify-between"><span>{t('Delivery_')}</span><span className="tabular-nums">{known ? (money.shipping === 0 ? t('Free') : egp(money.shipping)) : t('At checkout')}</span></div>
      <div className="flex justify-between border-t border-line pt-3 text-base font-bold"><span>{t('Total')}</span><span className="tabular-nums">{egp(total)}</span></div>
      <div className="flex justify-between pt-1 text-xs text-mute"><span>{money.vatRate === null ? t('Includes VAT') : t('Includes {r}% VAT', { r: money.vatRate })}</span><span className="tabular-nums">{egp(known ? money.vat : money.vatGoods)}</span></div>
      <p className="text-xs text-mute">{t('Free delivery over {x}.', { x: egp(FREE_DELIVERY_FROM) })}</p>
    </div>
  )
}

function PromoBox() {
  const { t } = useI18n()
  const { lines, promo, setPromo, bundle } = useCart()
  const [code, setCode] = useState('')
  const money = computeTotals(lines, '', promo, bundle)
  const invalid = promo.length > 0 && !money.promo
  return (
    <div className="mt-5 border-t border-line pt-4">
      {promo ? (
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold">{promo}{money.promo && <span className="ms-2 font-normal text-mute">{t(money.promo.label)}</span>}</span>
          <button onClick={() => setPromo('')} className="text-xs text-mute underline">{t('Remove')}</button>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setPromo(code); setCode('') }} className="flex gap-2">
          <input className="input !py-2 text-sm" value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('Promo code')} aria-label={t('Promo code')} />
          <button className="btn !px-4 !py-2 text-sm">{t('Apply')}</button>
        </form>
      )}
      {invalid && <p className="mt-2 text-xs font-semibold text-accent" role="alert">{t('That code is not valid.')}</p>}
      {money.promoMin !== undefined && <p className="mt-2 text-xs font-semibold text-accent" role="alert">{t('This code needs a subtotal of EGP {x}.', { x: money.promoMin.toLocaleString('en-US') })}</p>}
      {promo && money.promo && money.promoMin === undefined && <p className="mt-2 text-xs text-ok" role="status">{t('Code applied: {label}', { label: t(money.promo.label) })}</p>}
    </div>
  )
}

export default function CartPage() {
  useTitle('Your cart')
  const { t } = useI18n()
  const { lines, setQty, remove } = useCart()
  if (lines.length === 0) return (
    <div className="mx-auto max-w-md px-4 py-28 text-center">
      <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full bg-tile text-3xl">🛒</div>
      <h1 className="text-3xl font-black tracking-tight">{t('Your cart is empty')}</h1>
      <p className="mt-2 text-mute">{t('Nothing here yet. Start with the gear you touch the most: a keyboard or a mouse.')}</p>
      <div className="mt-8 flex justify-center gap-3"><Link to="/shop?category=keyboards" className="btn">{t('Keyboards')}</Link><Link to="/shop" className="btn-ghost">{t('All products')}</Link></div>
    </div>)
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-black tracking-tight">{t('Cart')}</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-line border-y border-line">
          {lines.map((l, i) => { const p = productSync(l.productId)!; return (
            <li key={i} className="flex gap-4 py-5 sm:gap-6">
              <Link to={`/product/${p.slug}`}><img src={variantImages(p, l.variant)[0]} alt="" className="h-24 w-24 rounded-2xl bg-tile object-cover sm:h-32 sm:w-32" /></Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-xs font-semibold uppercase tracking-wide text-mute">{p.brand}</p>
                <Link to={`/product/${p.slug}`} className="font-semibold hover:text-accent">{p.name}</Link>
                {l.variant && <p className="text-sm text-mute">{l.variant}</p>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                  <div className="flex items-center rounded-full border border-line text-sm"><button className="px-3 py-1.5" onClick={() => setQty(i, l.qty - 1)}>-</button><span className="w-5 text-center tabular-nums">{l.qty}</span><button className="px-3 py-1.5" onClick={() => setQty(i, l.qty + 1)}>+</button></div>
                  <span className="font-bold tabular-nums">{egp(unitPrice(p, l.variant) * l.qty)}</span>
                </div>
                <button onClick={() => remove(i)} className="mt-1 self-start text-xs text-mute underline">{t('Remove')}</button>
              </div>
            </li>) })}
        </ul>
        <aside className="h-fit rounded-3xl bg-tile p-6">
          <h2 className="mb-4 text-lg font-bold">{t('Order summary')}</h2><Summary /><PromoBox />
          <Link to="/checkout" className="btn mt-6 w-full">{t('Checkout')}</Link>
          <Link to="/shop" className="mt-3 block text-center text-sm text-mute underline">{t('Keep shopping')}</Link>
        </aside>
      </div>
    </div>
  )
}
