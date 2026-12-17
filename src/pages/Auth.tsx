import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { resetPassword } from '../api'
import { useI18n } from '../i18n'
import { useAuth } from '../auth'
import { useTitle } from '../motion'
import { Req } from '../ui'

function Shell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[420px] px-5 py-14 sm:py-20">
      <h1 className="text-3xl font-black tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-mute">{sub}</p>
      <div className="mt-8">{children}</div>
    </div>
  )
}
function useForm(fn: () => Promise<unknown>, done: () => void) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  return { busy, err, submit: async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(''); try { await fn(); done() } catch (x) { setErr(t((x as Error).message)) } finally { setBusy(false) } } }
}

export function SignIn() {
  const { t } = useI18n()
  useTitle('Sign in')
  const nav = useNavigate(); const [sp] = useSearchParams(); const next = sp.get('next') || '/account'
  const { signIn } = useAuth()
  const [email, setEmail] = useState(''); const [pw, setPw] = useState('')
  const f = useForm(() => signIn(email, pw), () => nav(next))
  return (
    <Shell title={t('Sign in')} sub={t('Welcome back to BENCH.')}>
      <form onSubmit={f.submit} className="space-y-5">
        <div><label className="label" htmlFor="e">{t('Email')}<Req /></label><input id="e" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required aria-required="true" /></div>
        <div><div className="flex items-center justify-between"><label className="label" htmlFor="p">{t('Password')}<Req /></label><Link to="/forgot-password" className="mb-1.5 text-xs text-mute underline">{t('Forgot password?')}</Link></div><input id="p" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required aria-required="true" /></div>
        {f.err && <p className="text-sm font-semibold text-accent" role="alert">{f.err}</p>}
        <button className="btn w-full" disabled={f.busy}>{f.busy ? t('Signing in...') : t('Sign in')}</button>
        <p className="text-center text-sm text-mute">{t('New here?')} <Link to="/signup" className="font-semibold text-ink underline">{t('Create an account')}</Link></p>
        <p className="text-center text-xs leading-relaxed text-mute">{t('Demo build. Accounts are stored in this browser only, so use a test account and never enter a real password.')}</p>
      </form>
    </Shell>
  )
}
export function SignUp() {
  const { t } = useI18n()
  useTitle('Create account')
  const nav = useNavigate(); const { signUp } = useAuth(); const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [pw, setPw] = useState('')
  const f = useForm(() => signUp(name, email, pw), () => nav('/account'))
  return (
    <Shell title={t('Create account')} sub={t('Save your details for faster checkout.')}>
      <form onSubmit={f.submit} className="space-y-5">
        <div><label className="label" htmlFor="n">{t('Full name')}<Req /></label><input id="n" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required aria-required="true" /></div>
        <div><label className="label" htmlFor="e">{t('Email')}<Req /></label><input id="e" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required aria-required="true" /></div>
        <div><label className="label" htmlFor="p">{t('Password')}<Req /></label><input id="p" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" required aria-required="true" /><p className="mt-1 text-xs text-mute">{t('At least 8 characters.')}</p></div>
        {f.err && <p className="text-sm font-semibold text-accent" role="alert">{f.err}</p>}
        <button className="btn w-full" disabled={f.busy}>{f.busy ? t('Creating account...') : t('Create account')}</button>
        <p className="text-center text-sm text-mute">{t('Already have an account?')} <Link to="/signin" className="font-semibold text-ink underline">{t('Sign in')}</Link></p>
        <p className="text-center text-xs leading-relaxed text-mute">{t('Demo build. The account lives in this browser only, so use a test password you do not use anywhere else.')}</p>
      </form>
    </Shell>
  )
}
export function Forgot() {
  const { t } = useI18n()
  useTitle('Reset password')
  const [email, setEmail] = useState(''); const [sent, setSent] = useState(false)
  const f = useForm(() => resetPassword(email), () => setSent(true))
  return (
    <Shell title={t('Reset password')} sub={t('Enter your email and we will send a reset link.')}>
      {sent ? <p className="rounded-xl bg-tile p-4 text-sm">If an account exists for <b>{email}</b>, a reset link is on its way. <Link to="/signin" className="font-semibold underline">{t('Back to sign in')}</Link></p> : (
        <form onSubmit={f.submit} className="space-y-5">
          <div><label className="label" htmlFor="e">{t('Email')}<Req /></label><input id="e" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required aria-required="true" /></div>
          {f.err && <p className="text-sm font-semibold text-accent" role="alert">{f.err}</p>}
          <button className="btn w-full" disabled={f.busy}>{f.busy ? t('Sending...') : t('Send reset link')}</button>
          <p className="text-center text-sm"><Link to="/signin" className="font-semibold underline">{t('Back to sign in')}</Link></p>
        </form>)}
    </Shell>
  )
}
