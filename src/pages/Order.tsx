import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ORDER_STEPS, canCancel, canReturn, cancelOrder, getOrder, requestReturn } from '../api'
import { egp } from '../cart'
import { useI18n } from '../i18n'
import { useTitle } from '../motion'
import { StatusPill } from '../ui'
import type { Order } from '../types'

const STEP_LABEL: Record<string, string> = { placed: 'Order placed', packed: 'Packed', shipped: 'Out for delivery', delivered: 'Delivered' }
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function Timeline({ order }: { order: Order }) {
  const { t } = useI18n()
  return (
    <ol className="mt-6 grid gap-4 sm:grid-cols-4">
      {ORDER_STEPS.map((s, i) => {
        const hit = order.timeline.find((e) => e.status === s)
        const current = order.status === s
        return (
          <li key={s} className="flex items-start gap-3 sm:block">
            <span className={'grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold ' + (hit ? 'bg-ink text-paper' : 'border border-line text-mute') + (current ? ' ring-2 ring-accent ring-offset-2 ring-offset-paper' : '')}>
              {hit ? '✓' : i + 1}
            </span>
            <span className="block">
              <span className={'mt-0 block text-sm font-semibold sm:mt-2 ' + (hit ? '' : 'text-mute')}>{t(STEP_LABEL[s])}</span>
              <span className="block text-xs text-mute">{hit ? day(hit.at) : t('Pending')}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function ReasonForm({ label, cta, onSubmit }: { label: string; cta: string; onSubmit: (r: string) => Promise<void> }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!open) return <button onClick={() => setOpen(true)} className="btn-ghost">{cta}</button>
  return (
    <form className="w-full" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('')
      try { await onSubmit(reason) } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
    }}>
      <label className="label" htmlFor="reason">{label}</label>
      <textarea id="reason" className="input min-h-20" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('Optional')} />
      {err && <p className="mt-2 text-sm font-semibold text-accent" role="alert">{err}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn !py-2" disabled={busy}>{busy ? t('Sending...') : cta}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost !py-2">{t('Cancel')}</button>
      </div>
    </form>
  )
}

export default function OrderPage() {
  useTitle('Your order')
  const { t } = useI18n()
  const { id = '' } = useParams()
  const [o, setO] = useState<Order | null | undefined>(undefined)
  useEffect(() => { getOrder(id).then(setO) }, [id])
  if (o === undefined) return <div className="mx-auto max-w-xl space-y-4 px-4 py-16"><div className="skeleton h-12 w-12 !rounded-full" /><div className="skeleton h-10 w-3/4" /><div className="skeleton h-40" /></div>
  if (!o) return (
    <div className="py-28 text-center">
      <h1 className="text-xl font-bold">{t('Order not found')}</h1>
      <p className="mt-2 text-sm text-mute">{t('Check the number and the email it was placed with.')}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/track" className="btn">{t('Track an order')}</Link><Link to="/shop" className="btn-ghost">{t('Back to the shop')}</Link></div>
    </div>
  )
  const cancelled = o.status === 'cancelled'
  const delivered = o.timeline.find((e) => e.status === 'delivered')
  const cancelEvent = o.timeline.find((e) => e.status === 'cancelled')
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <StatusPill status={o.status} />
        <p className="text-sm text-mute">{t('Order')} {o.id} · {day(o.createdAt)}</p>
      </div>
      <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{cancelled ? t('This order is cancelled.') : t('Thanks, your order is in.')}</h1>
      <p className="mt-2 text-sm text-mute">
        {t('A confirmation goes to')} <b className="text-ink">{o.email}</b>.{' '}
        {delivered ? t('Delivered on {d}.', { d: day(delivered.at) })
          : cancelled ? t('Nothing was charged for this order.')
          : ['cairo', 'giza'].includes(o.city.toLowerCase()) ? t('It arrives tomorrow.') : t('It arrives in 2 to 4 days.')}
      </p>

      <div className="mt-8 rounded-3xl border border-line bg-card/60 p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-mute">{t('Tracking')}</p>
        <Timeline order={o} />
        {cancelled && cancelEvent && <p className="mt-4 text-sm text-mute">{t('Cancelled on {d}.', { d: day(cancelEvent.at) })}</p>}
      </div>

      {o.returnRequest && (
        <div className="mt-4 rounded-2xl bg-tile p-4 text-sm">
          <p className="font-semibold">{cancelled ? t('Cancellation reason') : t('Return requested')}</p>
          <p className="mt-1 text-mute">{o.returnRequest.reason || t('No reason given')} · {day(o.returnRequest.at)}</p>
        </div>
      )}

      <ul className="mt-8 divide-y divide-line border-y border-line">{o.lines.map((l, i) => <li key={i} className="flex items-center gap-4 py-4 text-sm"><img src={l.image} className="h-16 w-16 rounded-xl bg-tile object-cover" alt="" /><span className="flex-1">{l.name}{l.variant && <span className="text-mute"> · {l.variant}</span>}<br /><span className="text-mute">{t('Qty')} {l.qty}</span></span><b className="tabular-nums">{egp(l.price * l.qty)}</b></li>)}</ul>
      <div className="mt-4 space-y-1 text-sm"><div className="flex justify-between"><span>{t('Subtotal')}</span><span>{egp(o.subtotal)}</span></div>{!!o.discount && <div className="flex justify-between text-ok"><span>{t('Discount')}{o.promo ? ' ' + o.promo : ''}</span><span>-{egp(o.discount)}</span></div>}<div className="flex justify-between"><span>{t('Delivery_')}</span><span>{o.shipping ? egp(o.shipping) : t('Free')}</span></div><div className="flex justify-between text-base font-bold"><span>{t('Total paid')}</span><span>{egp(o.total)}</span></div>{typeof o.vat === 'number' && <div className="flex justify-between pt-1 text-xs text-mute"><span>{t('Includes VAT')}</span><span className="tabular-nums">{egp(o.vat)}</span></div>}</div>

      <div className="mt-8 flex flex-wrap items-start gap-3">
        {canCancel(o) && <ReasonForm label={t('Why are you cancelling?')} cta={t('Cancel this order')} onSubmit={async (r) => { setO(await cancelOrder(o.id, r)) }} />}
        {canReturn(o) && <ReasonForm label={t('Why are you returning it?')} cta={t('Request a return')} onSubmit={async (r) => { setO(await requestReturn(o.id, r)) }} />}
        <Link to="/shop" className="btn">{t('Keep shopping')}</Link>
        <Link to="/account" className="btn-ghost">{t('Your account')}</Link>
      </div>
      <p className="mt-6 text-xs text-mute">{t('Returns are open for 14 days after delivery.')}</p>
    </div>
  )
}
