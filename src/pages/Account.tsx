import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ordersFor } from '../api'
import { useAuth } from '../auth'
import { egp } from '../cart'
import { useTitle } from '../motion'
import { useI18n } from '../i18n'
import { StatusPill } from '../ui'
import type { Order } from '../types'

export default function Account() {
  const { t } = useI18n()
  useTitle('Account')
  const { user, signOut } = useAuth()
  const nav = useNavigate()
  const [orders, setOrders] = useState<Order[] | null>(null)
  useEffect(() => { if (user) ordersFor(user.email).then(setOrders) }, [user])

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6">
        <h1 className="text-3xl font-black tracking-tight">{t('Your account')}</h1>
        <p className="mt-3 text-sm text-mute">{t('Sign in to see your orders and saved details. Accounts live in this browser for the demo.')}</p>
        <div className="mt-8 flex justify-center gap-3"><Link to="/signin" className="btn">{t('Sign in')}</Link><Link to="/signup" className="btn-ghost">{t('Create account')}</Link></div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pt-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tight">{t('Hi, {name}', { name: user.name.split(' ')[0] })}</h1>
          <p className="mt-1 text-sm text-mute">{user.email} · member since {new Date(user.since).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</p>
        </div>
        <div className="flex gap-3">
          {user.role === 'admin' && <Link to="/admin" className="btn-ghost !py-2">{t('Admin panel')}</Link>}
          <button onClick={() => { signOut(); nav('/') }} className="btn-ghost !py-2">{t('Sign out')}</button>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-bold">{t('Your orders')}</h2>
        {orders === null ? (
          <div className="mt-4 space-y-3"><div className="skeleton h-20" /><div className="skeleton h-20" /></div>
        ) : orders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-line bg-card/60 p-8 text-center">
            <p className="font-semibold">{t('No orders yet')}</p>
            <p className="mt-1 text-sm text-mute">{t('Orders placed while signed in are kept in this browser and show up here.')}</p>
            <Link to="/shop" className="btn mt-5">{t('Start a setup')}</Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-4 py-4">
                <div className="flex -space-x-3">{o.lines.slice(0, 3).map((l, i) => <img key={i} src={l.image} alt="" className="h-12 w-12 rounded-xl border-2 border-paper bg-tile object-cover" />)}</div>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">{o.id}<StatusPill status={o.status} /></p>
                  <p className="text-sm text-mute">{new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · {o.lines.reduce((a, l) => a + l.qty, 0)} items · {o.city}</p>
                </div>
                <p className="font-semibold tabular-nums">{egp(o.total)}</p>
                <Link to={`/order/${o.id}`} className="text-sm font-semibold underline">View</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        <Link to="/wishlist" className="rounded-2xl bg-tile p-5 transition hover:bg-ink hover:text-paper"><p className="font-bold">{t('Wishlist')}</p><p className="text-sm text-mute">{t('Products you saved for later')}</p></Link>
        <Link to="/compare" className="rounded-2xl bg-tile p-5 transition hover:bg-ink hover:text-paper"><p className="font-bold">{t('Compare')}</p><p className="text-sm text-mute">{t('Two or three products side by side')}</p></Link>
      </section>
    </div>
  )
}
