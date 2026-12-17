import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { allProductsSync, brandsSync, categoriesSync, createBrand, createCategory, createProduct, deleteBrand, deleteCategory, deleteProduct, listBrands, listCategories, renameCategory, resetCatalogue, updateProduct, vatRateOf, DEFAULT_VAT_RATE } from '../api'
import { useAuth } from '../auth'
import { egp } from '../cart'
import { useTitle } from '../motion'
import { Req } from '../ui'
import { useI18n } from '../i18n'
import type { Product } from '../types'

type Draft = {
  name: string; brand: string; category: string; price: string; blurb: string
  specs: string; images: string; inStock: boolean; vatRate: string
}

const emptyDraft = (category: string, brand: string): Draft => ({
  name: '', brand, category, price: '', blurb: '', specs: '',
  images: '/img/logitech-g-pro-x-superlight-2-1.webp', inStock: true, vatRate: String(DEFAULT_VAT_RATE),
})

const toDraft = (p: Product): Draft => ({
  name: p.name, brand: p.brand, category: p.category, price: String(p.price),
  blurb: p.blurb, specs: p.specs.join(', '), images: p.images.join('\n'), inStock: p.inStock,
  vatRate: String(vatRateOf(p)),
})

type Cat = { slug: string; name: string; count?: number }

export default function Admin() {
  useTitle('Admin')
  const { t } = useI18n()
  const { user } = useAuth()
  const [items, setItems] = useState<Product[]>(() => allProductsSync())
  const [cats, setCats] = useState<Cat[]>(() => categoriesSync())
  const [brands, setBrands] = useState<string[]>(() => brandsSync())
  const [active, setActive] = useState<string>('all')
  const [editing, setEditing] = useState<Product | null>(null)
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<Draft>(emptyDraft('keyboards', ''))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [flash, setFlash] = useState('')
  const [q, setQ] = useState('')
  const [newCat, setNewCat] = useState('')
  const [renaming, setRenaming] = useState<string | null>(null)
  const [renameTo, setRenameTo] = useState('')
  const [newBrand, setNewBrand] = useState('')

  const refresh = () => {
    setItems([...allProductsSync()])
    setCats(categoriesSync().map((c) => ({ ...c, count: allProductsSync().filter((p) => p.category === c.slug).length })))
    listBrands().then(setBrands)
  }
  useEffect(() => { refresh(); listCategories().then((c) => setCats(c)) }, [])

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6">
        <h1 className="text-3xl font-black tracking-tight">{t('Admin panel')}</h1>
        <p className="mt-3 text-sm text-mute">This area is behind the local account. Sign in to manage the catalogue.</p>
        <div className="mt-8 flex justify-center gap-3"><Link to="/signin?next=/admin" className="btn">{t('Sign in')}</Link><Link to="/" className="btn-ghost">{t('Back to the shop')}</Link></div>
      </div>
    )
  }
  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6">
        <h1 className="text-3xl font-black tracking-tight">{t('Admin panel')}</h1>
        <p className="mt-3 text-sm text-mute">{t('This account is not an admin. The panel only opens for the admin account.')}</p>
        <p className="mt-2 text-xs text-mute">{t('Signed in as')} {user.email}</p>
        <div className="mt-8 flex justify-center gap-3"><Link to="/account" className="btn">{t('Your account')}</Link><Link to="/" className="btn-ghost">{t('Back to the shop')}</Link></div>
      </div>
    )
  }

  const openNew = () => {
    setCreating(true); setEditing(null); setErr(''); setFlash('')
    setDraft(emptyDraft(active === 'all' ? cats[0]?.slug ?? 'keyboards' : active, brands[0] ?? ''))
  }
  const openEdit = (p: Product) => { setCreating(false); setEditing(p); setDraft(toDraft(p)); setErr(''); setFlash('') }
  const close = () => { setCreating(false); setEditing(null); setErr('') }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const price = Number(draft.price)
    if (draft.name.trim().length < 2) return setErr(t('Give the product a name.'))
    if (!draft.brand.trim()) return setErr(t('Add a brand.'))
    if (!Number.isFinite(price) || price <= 0) return setErr(t('Price has to be a number above zero.'))
    const images = draft.images.split('\n').map((s) => s.trim()).filter(Boolean)
    if (images.length === 0) return setErr(t('At least one image path is needed.'))
    setBusy(true); setErr('')
    const payload = {
      name: draft.name.trim(), brand: draft.brand.trim(), category: draft.category, price,
      blurb: draft.blurb.trim(), specs: draft.specs.split(',').map((s) => s.trim()).filter(Boolean),
      images, inStock: draft.inStock, variants: editing?.variants ?? [],
      vatRate: Number(draft.vatRate) >= 0 ? Number(draft.vatRate) : DEFAULT_VAT_RATE,
      source: editing?.source ?? { retailer: 'bench-admin', handle: '' },
    }
    try {
      if (editing) { await updateProduct(editing.id, payload); setFlash(t('Saved') + ' ' + payload.name) }
      else { await createProduct(payload); setFlash(t('Added') + ' ' + payload.name) }
      close(); refresh()
    } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }

  const remove = async (p: Product) => {
    if (!confirm(`Delete ${p.name}? This only changes the local catalogue.`)) return
    await deleteProduct(p.id)
    setFlash(t('Deleted') + ' ' + p.name)
    refresh()
  }

  const toggleStock = async (p: Product) => {
    await updateProduct(p.id, { ...p, inStock: !p.inStock })
    refresh()
  }

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    try {
      const c = await createCategory(newCat)
      setNewCat(''); setActive(c.slug); setFlash(t('Added') + ' ' + c.name); refresh()
    } catch (x) { setErr((x as Error).message) }
  }
  const saveRename = async (slug: string) => {
    setErr('')
    try { await renameCategory(slug, renameTo); setRenaming(null); setFlash(t('Saved')); refresh() }
    catch (x) { setErr((x as Error).message) }
  }
  const dropCategory = async (slug: string) => {
    if (!confirm(`Delete the category ${slug}?`)) return
    setErr('')
    try { await deleteCategory(slug); if (active === slug) setActive('all'); setFlash(t('Deleted')); refresh() }
    catch (x) { setErr((x as Error).message) }
  }
  const addBrand = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    try { const b = await createBrand(newBrand); setNewBrand(''); setFlash(t('Added') + ' ' + b); refresh() }
    catch (x) { setErr((x as Error).message) }
  }
  const dropBrand = async (name: string) => {
    setErr('')
    try { await deleteBrand(name); setFlash(t('Deleted')); refresh() }
    catch (x) { setErr((x as Error).message) }
  }

  const inCat = active === 'all' ? items : items.filter((p) => p.category === active)
  const shown = inCat.filter((p) => (p.name + ' ' + p.brand + ' ' + p.category).toLowerCase().includes(q.toLowerCase()))
  const formOpen = creating || !!editing
  const activeName = active === 'all' ? t('All products') : cats.find((c) => c.slug === active)?.name ?? active

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-accent">{t('Admin')}</p>
          <h1 className="mt-1 text-4xl font-black tracking-tight">{t('Catalogue')}</h1>
          <p className="mt-1 text-sm text-mute">{t(items.length === 1 ? '{n} product' : '{n} products', { n: items.length })} · {t(cats.length === 1 ? '{n} category' : '{n} categories', { n: cats.length })} · {t('signed in as')} {user.email}</p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/orders" className="btn-ghost !py-2">{t('Orders')}</Link>
          <button onClick={() => { resetCatalogue().then(refresh); setFlash(t('Catalogue reset to the seeded JSON')) }} className="btn-ghost !py-2">{t('Reset')}</button>
          <button onClick={openNew} className="btn !py-2">{t('New product')}</button>
        </div>
      </div>

      {flash && <p className="mt-4 rounded-xl bg-tile px-4 py-2 text-sm font-medium" role="status">{flash}</p>}
      {err && <p className="mt-4 text-sm font-semibold text-accent" role="alert">{err}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="rounded-3xl border border-line bg-card/60 p-4">
          <p className="px-2 text-xs font-bold uppercase tracking-[0.15em] text-mute">{t('Categories')}</p>
          <button
            onClick={() => { setActive('all'); setCreating(false); setEditing(null) }}
            className={'mt-2 flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm font-semibold ' + (active === 'all' ? 'bg-ink text-paper' : 'hover:bg-tile')}
          >
            <span>{t('All products')}</span><span className="tabular-nums opacity-70">{items.length}</span>
          </button>
          <ul className="mt-1 space-y-0.5">
            {cats.map((c) => (
              <li key={c.slug}>
                {renaming === c.slug ? (
                  <div className="flex items-center gap-1 px-1 py-1">
                    <input value={renameTo} onChange={(e) => setRenameTo(e.target.value)} className="input !py-1 text-sm" aria-label={t('Category name')} />
                    <button onClick={() => saveRename(c.slug)} className="rounded-lg bg-ink px-2 py-1 text-xs font-semibold text-paper">{t('Save')}</button>
                    <button onClick={() => setRenaming(null)} className="px-1 text-xs text-mute">{t('Cancel')}</button>
                  </div>
                ) : (
                  <div className={'group flex items-center justify-between rounded-xl px-3 py-2 text-sm ' + (active === c.slug ? 'bg-ink text-paper' : 'hover:bg-tile')}>
                    <button onClick={() => { setActive(c.slug); setCreating(false); setEditing(null) }} className="flex-1 text-start font-medium">{t(c.name)}</button>
                    <span className={'tabular-nums ' + (active === c.slug ? 'opacity-70' : 'text-mute')}>{c.count ?? 0}</span>
                    <button onClick={() => { setRenaming(c.slug); setRenameTo(c.name) }} aria-label={t('Rename')} className={'ms-2 text-xs underline ' + (active === c.slug ? 'opacity-80' : 'text-mute')}>{t('Rename')}</button>
                    <button onClick={() => dropCategory(c.slug)} aria-label={t('Delete')} className={'ms-2 text-xs underline ' + (active === c.slug ? 'opacity-80' : 'text-accent')}>{t('Delete')}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <form onSubmit={addCategory} className="mt-4 border-t border-line pt-4">
            <label className="label" htmlFor="newcat">{t('New category')}</label>
            <div className="flex gap-2">
              <input id="newcat" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder={t('Category name')} className="input !py-2 text-sm" />
              <button className="btn !px-3 !py-2 text-sm">{t('Add')}</button>
            </div>
          </form>
          <div className="mt-5 border-t border-line pt-4">
            <p className="px-1 text-xs font-bold uppercase tracking-[0.15em] text-mute">{t('Brands')} ({brands.length})</p>
            <form onSubmit={addBrand} className="mt-2 flex gap-2">
              <input value={newBrand} onChange={(e) => setNewBrand(e.target.value)} placeholder={t('New brand')} aria-label={t('New brand')} className="input !py-2 text-sm" />
              <button className="btn !px-3 !py-2 text-sm">{t('Add')}</button>
            </form>
            <ul className="mt-2 max-h-56 space-y-0.5 overflow-y-auto pe-1">
              {brands.map((b) => (
                <li key={b} className="flex items-center justify-between rounded-lg px-2 py-1 text-sm hover:bg-tile">
                  <span>{b}</span>
                  <button onClick={() => dropBrand(b)} className="text-xs text-accent underline">{t('Delete')}</button>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <section>
          {formOpen && (
            <form onSubmit={save} className="mb-6 rounded-3xl border border-line bg-card/70 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">{editing ? t('Edit') + ' ' + editing.name : t('New product')}</h2>
                <button type="button" onClick={close} className="text-sm font-semibold text-mute hover:text-ink">{t('Cancel')}</button>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="an">{t('Name')}<Req /></label><input id="an" className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required aria-required="true" /></div>
                <div><label className="label" htmlFor="ab">{t('Brand')}</label>
                  <select id="ab" className="input" value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value })}>
                    <option value="">{t('Pick a brand')}</option>
                    {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                    {draft.brand && !brands.includes(draft.brand) && <option value={draft.brand}>{draft.brand}</option>}
                  </select>
                </div>
                <div><label className="label" htmlFor="ac">{t('Category')}</label><select id="ac" className="input" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
                <div><label className="label" htmlFor="ap">{t('Price (EGP)')}<Req /></label><input id="ap" className="input" inputMode="numeric" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value.replace(/[^\d.]/g, '') })} required aria-required="true" /></div>
                <div><label className="label" htmlFor="av">{t('VAT rate (%)')}</label><input id="av" className="input" inputMode="numeric" value={draft.vatRate} onChange={(e) => setDraft({ ...draft, vatRate: e.target.value.replace(/[^\d.]/g, '') })} /><p className="mt-1 text-xs text-mute">{t('Each product carries its own VAT rate.')}</p></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="ad">{t('Short description')}</label><input id="ad" className="input" value={draft.blurb} onChange={(e) => setDraft({ ...draft, blurb: e.target.value })} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="as">{t('Specs, comma separated')}</label><input id="as" className="input" value={draft.specs} onChange={(e) => setDraft({ ...draft, specs: e.target.value })} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="ai">{t('Image paths, one per line')}<Req /></label><textarea id="ai" rows={3} className="input font-mono text-xs" value={draft.images} onChange={(e) => setDraft({ ...draft, images: e.target.value })} /></div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.inStock} onChange={(e) => setDraft({ ...draft, inStock: e.target.checked })} /> {t('In stock')}</label>
              </div>
              <div className="mt-5 flex gap-3">
                <button className="btn" disabled={busy}>{busy ? t('Saving...') : editing ? t('Save changes') : t('Add product')}</button>
                <button type="button" onClick={close} className="btn-ghost">{t('Cancel')}</button>
              </div>
            </form>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black tracking-tight">{t(activeName)}</h2>
              <p className="text-sm text-mute">{t(shown.length === 1 ? '{n} product' : '{n} products', { n: shown.length })}</p>
            </div>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Filter these products')} aria-label="Filter products" className="input !w-auto min-w-[240px]" />
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[680px] text-sm">
              <thead className="bg-tile text-start text-xs uppercase tracking-wide text-mute">
                <tr><th className="p-3">{t('Product')}</th><th className="p-3">{t('Brand')}</th><th className="p-3">{t('Price')}</th><th className="p-3">{t('Stock')}</th><th className="p-3 text-right">{t('Actions')}</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((p) => (
                  <tr key={p.id} className="align-middle hover:bg-tile/40">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <img src={p.images[0]} alt="" className="h-11 w-11 rounded-lg bg-tile object-cover" />
                        <div><p className="font-medium">{p.name}</p><p className="text-xs text-mute">{p.slug}</p></div>
                      </div>
                    </td>
                    <td className="p-3 text-mute">{p.brand}</td>
                    <td className="p-3 font-semibold tabular-nums">{egp(p.price)}<span className="ms-1 text-xs font-normal text-mute">+{vatRateOf(p)}%</span></td>
                    <td className="p-3"><button onClick={() => toggleStock(p)} className={'rounded-full px-3 py-1 text-xs font-semibold ' + (p.inStock ? 'bg-ok/15 text-ok' : 'bg-ink text-paper')}>{p.inStock ? t('In stock') : t('Sold out')}</button></td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(p)} className="text-sm font-semibold underline">{t('Edit')}</button>
                      <button onClick={() => remove(p)} className="ms-4 text-sm font-semibold text-accent underline">{t('Delete')}</button>
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-mute">{t('Nothing in this category yet.')}</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-mute">{t('Admin edits persist in this browser and seed from the catalogue JSON. Supabase would replace the functions in api.ts and nothing on this page.')}</p>
        </section>
      </div>
    </div>
  )
}
