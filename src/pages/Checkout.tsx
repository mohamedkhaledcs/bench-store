import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { egp, useCart } from '../cart'
import { computeTotals, placeOrder, productSync, unitPrice, variantImages } from '../api'
import { Summary } from './Cart'
import { useI18n } from '../i18n'
import { useTitle } from '../motion'
import { Req } from '../ui'

const GOV = ['Cairo', 'Giza', 'Alexandria', 'Qalyubia', 'Dakahlia', 'Sharqia', 'Gharbia', 'Other']
export type Info = { name: string; email: string; phone: string; address: string; city: string }
export const loadInfo = (): Info => { try { return JSON.parse(sessionStorage.getItem('bench-info') || '') } catch { return { name: '', email: '', phone: '', address: '', city: 'Cairo' } } }

function Steps({ at }: { at: number }) {
  const { t } = useI18n()
  return <ol className="mb-8 flex gap-2 text-xs font-semibold uppercase tracking-wide">{['Delivery_', 'Payment', 'Done'].map((s, i) => <li key={s} className={'rounded-full px-3 py-1 ' + (i === at ? 'bg-ink text-paper' : 'bg-tile text-mute')}>{i + 1}. {t(s)}</li>)}</ol>
}
function Empty() {
  const { t } = useI18n()
  return <div className="py-28 text-center"><h1 className="text-xl font-bold">{t('Your cart is empty')}</h1><Link to="/shop" className="btn mt-6">{t('Browse the shop')}</Link></div> }

export function CheckoutPage() {
  useTitle('Checkout')
  const { t } = useI18n()
  const { lines, promo, bundle } = useCart()
  const nav = useNavigate()
  const [f, setF] = useState<Info>(loadInfo)
  const [err, setErr] = useState('')
  if (!lines.length) return <Empty />
  const set = (k: keyof Info) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const ship = computeTotals(lines, f.city, promo, bundle).shipping
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Steps at={0} /><h1 className="text-4xl font-black tracking-tight">{t('Checkout')}</h1>
      <form className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]" onSubmit={(e) => { e.preventDefault(); if (!f.name || !f.email.includes('@') || f.phone.length < 10 || !f.address) { setErr(t('Fill in every field. Phone needs 10+ digits.')); return } sessionStorage.setItem('bench-info', JSON.stringify(f)); nav('/payment') }}>
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label className="label" htmlFor="n">{t('Full name')}<Req /></label><input id="n" className="input" value={f.name} onChange={set('name')} autoComplete="name" required aria-required="true" /></div>
            <div><label className="label" htmlFor="p">{t('Phone')}<Req /></label><input id="p" className="input" value={f.phone} onChange={set('phone')} inputMode="tel" required aria-required="true" placeholder="01x xxxx xxxx" /></div>
          </div>
          <div><label className="label" htmlFor="e">{t('Email')}<Req /></label><input id="e" type="email" className="input" value={f.email} onChange={set('email')} autoComplete="email" required aria-required="true" /></div>
          <div><label className="label" htmlFor="a">{t('Street address')}<Req /></label><input id="a" className="input" value={f.address} onChange={set('address')} autoComplete="street-address" required aria-required="true" /></div>
          <div><label className="label" htmlFor="c">{t('Governorate')}<Req /></label><select id="c" className="input" value={f.city} onChange={set('city')} aria-required="true">{GOV.map((g) => <option key={g} value={g}>{t(g)}</option>)}</select></div>
          <div className="rounded-2xl bg-tile p-4 text-sm"><p className="font-semibold">{['Cairo', 'Giza'].includes(f.city) ? t('Next-day delivery') : t('Delivery in 2 to 4 days')}</p><p className="text-mute">{ship === 0 ? t('Delivery is free on this order.') : t('Delivery fee {x}. Free over EGP 3,000.', { x: egp(ship) })}</p></div>
          {err && <p className="text-sm font-semibold text-accent" role="alert">{err}</p>}
          <button className="btn w-full sm:w-auto">{t('Continue to payment')}</button>
        </div>
        <aside className="h-fit rounded-3xl bg-tile p-6">
          <h2 className="mb-4 text-lg font-bold">{t('Your order')}</h2>
          <ul className="mb-5 space-y-3">{lines.map((l, i) => { const p = productSync(l.productId)!; return <li key={i} className="flex items-center gap-3 text-sm"><img src={p.images[0]} className="h-14 w-14 rounded-xl object-cover" alt="" /><span className="flex-1">{p.name} <span className="text-mute">x{l.qty}</span></span><span className="tabular-nums">{egp(unitPrice(p, l.variant) * l.qty)}</span></li> })}</ul>
          <Summary city={f.city} />
        </aside>
      </form>
    </div>
  )
}

export function PaymentPage() {
  useTitle('Payment')
  const { t } = useI18n()
  const { lines, promo, bundle, clear } = useCart()
  const nav = useNavigate()
  const info = loadInfo()
  const [card, setCard] = useState({ number: '', name: '', exp: '', cvc: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!lines.length) return <Empty />
  if (!info.email) return <div className="py-28 text-center"><p className="font-bold">{t('Add delivery details first.')}</p><Link to="/checkout" className="btn mt-6">Go to checkout</Link></div>
  const money = computeTotals(lines, info.city, promo, bundle)
  const ship = money.shipping
  const fmt = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim()
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (card.number.replace(/\s/g, '').length < 16 || !card.name || !/^\d\d\/\d\d$/.test(card.exp) || card.cvc.length < 3) { setErr(t('Check the card number, name, expiry (MM/YY) and CVC.')); return }
    setBusy(true); setErr('')
    const o = await placeOrder({ email: info.email, city: info.city, subtotal: money.subtotal, shipping: ship, discount: money.discount, promo: money.promoDiscount > 0 ? promo : undefined, total: money.total, vat: money.vat,
      lines: lines.map((l) => { const p = productSync(l.productId)!; return { name: p.brand + ' ' + p.name, variant: l.variant, qty: l.qty, price: unitPrice(p, l.variant), image: variantImages(p, l.variant)[0] } }) })
    clear(); nav('/order/' + o.id)
  }
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Steps at={1} /><h1 className="text-4xl font-black tracking-tight">{t('Payment')}</h1>
      <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="max-w-xl space-y-5">
          <p className="text-xs leading-relaxed text-mute">{t('Demo checkout. No payment provider is connected, nothing is charged and no card details are stored. Use a made-up number below, never a real card.')}</p>
          <div><label className="label" htmlFor="cn">{t('Card number')}<Req /></label><input id="cn" className="input tabular-nums" inputMode="numeric" placeholder={t('Test card 4242 4242 4242 4242')} autoComplete="cc-number" value={card.number} onChange={(e) => setCard({ ...card, number: fmt(e.target.value) })} /></div>
          <div><label className="label" htmlFor="nm">{t('Name on card')}<Req /></label><input id="nm" className="input" autoComplete="cc-name" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-5">
            <div><label className="label" htmlFor="ex">{t('Expiry')}<Req /></label><input id="ex" className="input" placeholder="MM/YY" maxLength={5} autoComplete="cc-exp" value={card.exp} onChange={(e) => { let v = e.target.value.replace(/[^\d]/g, '').slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2); setCard({ ...card, exp: v }) }} /></div>
            <div><label className="label" htmlFor="cv">{t('CVC')}<Req /></label><input id="cv" className="input" inputMode="numeric" maxLength={4} autoComplete="cc-csc" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '') })} /></div>
          </div>
          {err && <p className="text-sm font-semibold text-accent" role="alert">{err}</p>}
          <div className="flex gap-3"><Link to="/checkout" className="btn-ghost">{t('Back')}</Link><button className="btn flex-1 sm:flex-none" disabled={busy}>{busy ? t('Placing order...') : t('Place order') + ' · ' + egp(money.total)}</button></div>
        </div>
        <aside className="h-fit rounded-3xl bg-tile p-6"><h2 className="mb-4 text-lg font-bold">{t('Delivering to')}</h2><p className="mb-5 text-sm text-mute">{info.name}<br />{info.address}, {info.city}</p><Summary city={info.city} /></aside>
      </form>
    </div>
  )
}
