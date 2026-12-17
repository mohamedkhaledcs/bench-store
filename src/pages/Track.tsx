import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { findOrder } from '../api'
import { useI18n } from '../i18n'
import { useTitle } from '../motion'
import { Req } from '../ui'

export default function Track() {
  useTitle('Track an order')
  const { t } = useI18n()
  const nav = useNavigate()
  const [id, setId] = useState('')
  const [email, setEmail] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      const o = await findOrder(id, email)
      if (!o) { setErr(t('No order matches that number and email.')); return }
      nav('/order/' + o.id)
    } finally { setBusy(false) }
  }
  return (
    <div className="mx-auto w-full max-w-[420px] px-5 py-14 sm:py-20">
      <h1 className="text-3xl font-black tracking-tight">{t('Track an order')}</h1>
      <p className="mt-2 text-sm text-mute">{t('Your order number is on the confirmation, in the form BN-123456.')}</p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <div><label className="label" htmlFor="o">{t('Order number')}<Req /></label><input id="o" className="input" value={id} onChange={(e) => setId(e.target.value)} required aria-required="true" placeholder="BN-123456" autoComplete="off" /></div>
        <div><label className="label" htmlFor="e">{t('Email')}<Req /></label><input id="e" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required aria-required="true" autoComplete="email" /></div>
        {err && <p className="text-sm font-semibold text-accent" role="alert">{err}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? t('Looking...') : t('Track order')}</button>
      </form>
      <p className="mt-6 text-sm text-mute">{t('Signed in?')} <Link to="/account" className="font-semibold text-ink underline">{t('Your orders are in your account')}</Link>.</p>
    </div>
  )
}
