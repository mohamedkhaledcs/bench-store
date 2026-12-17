import { useState } from 'react'
import { Link } from 'react-router-dom'
import { allOrdersSync, setOrderStatus } from '../api'
import { useAuth } from '../auth'
import { egp } from '../cart'
import { useI18n } from '../i18n'
import { useTitle } from '../motion'
import { StatusPill } from '../ui'
import type { OrderStatus } from '../types'

const STATUS_LABEL: Record<string, string> = { placed: 'Order placed', packed: 'Packed', shipped: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' }
const ALL: OrderStatus[] = ['placed', 'packed', 'shipped', 'delivered', 'cancelled']

export default function AdminOrders() {
  useTitle('Orders')
  const { t } = useI18n()
  const { user } = useAuth()
  const [rows, setRows] = useState(() => allOrdersSync())
  const [err, setErr] = useState('')
  if (!user) return (
    <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">{t('Orders')}</h1>
      <p className="mt-3 text-sm text-mute">{t('This area is behind the local account. Sign in to manage orders.')}</p>
      <div className="mt-8 flex justify-center gap-3"><Link to="/signin?next=/admin/orders" className="btn">{t('Sign in')}</Link><Link to="/" className="btn-ghost">{t('Back to the shop')}</Link></div>
    </div>
  )
  if (user.role !== 'admin') return (
    <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">{t('Orders')}</h1>
      <p className="mt-3 text-sm text-mute">{t('This account is not an admin. The panel only opens for the admin account.')}</p>
      <div className="mt-8 flex justify-center gap-3"><Link to="/account" className="btn">{t('Your account')}</Link><Link to="/" className="btn-ghost">{t('Back to the shop')}</Link></div>
    </div>
  )
  const move = async (id: string, status: OrderStatus) => {
    setErr('')
    try { await setOrderStatus(id, status); setRows(allOrdersSync()) } catch (e) { setErr(t((e as Error).message)) }
  }
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-accent">{t('Admin')}</p>
          <h1 className="mt-1 text-4xl font-black tracking-tight">{t('Orders')}</h1>
          <p className="mt-1 text-sm text-mute">{t(rows.length === 1 ? '{n} order' : '{n} orders', { n: rows.length })} · {t('stored in this browser')}</p>
        </div>
        <Link to="/admin" className="btn-ghost !py-2">{t('Catalogue')}</Link>
      </div>
      {err && <p className="mt-4 text-sm font-semibold text-accent" role="alert">{err}</p>}
      {rows.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-line bg-card/60 p-10 text-center">
          <p className="font-semibold">{t('No orders yet')}</p>
          <p className="mt-1 text-sm text-mute">{t('Place one from the shop and it shows up here.')}</p>
          <Link to="/shop" className="btn mt-5">{t('Browse the shop')}</Link>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {rows.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">{o.id} <StatusPill status={o.status} /></p>
                <p className="text-sm text-mute">{o.email} · {o.city} · {new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                {o.returnRequest && <p className="text-xs font-semibold text-accent">{t('Return requested')}{o.returnRequest.reason ? ': ' + o.returnRequest.reason : ''}</p>}
              </div>
              <p className="font-semibold tabular-nums">{egp(o.total)}</p>
              <select className="input !w-auto !py-1.5 text-sm" value={o.status} aria-label={t('Status')} onChange={(e) => move(o.id, e.target.value as OrderStatus)}>
                {ALL.map((s) => <option key={s} value={s}>{t(STATUS_LABEL[s])}</option>)}
              </select>
              <Link to={`/order/${o.id}`} className="text-sm font-semibold underline">{t('View')}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
