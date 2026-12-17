import { Link } from 'react-router-dom'
import { productSync } from '../api'
import { useSaved } from '../saved'
import { Grid, ProductCard } from '../ui'
import { useI18n } from '../i18n'
import { useTitle } from '../motion'

export default function WishlistPage() {
  useTitle('Wishlist')
  const { t } = useI18n()
  const { wishlist, compare, clearCompare } = useSaved()
  const items = wishlist.map((id) => productSync(id)).filter(Boolean)
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tight">{t('Wishlist')}</h1>
          <p className="mt-1 text-sm text-mute">{items.length === 0 ? t('Nothing saved yet') : t('{n} products saved', { n: items.length })} · {t('saved in this browser')}</p>
        </div>
        {compare.length > 0 && (
          <div className="flex items-center gap-3 text-sm">
            <Link to="/compare" className="btn-ghost !py-2">{t('Compare')} {compare.length}</Link>
            <button onClick={clearCompare} className="text-mute underline hover:text-ink">{t('Clear comparison')}</button>
          </div>
        )}
      </div>
      {items.length === 0 ? (
        <div className="mt-16 rounded-3xl border border-line bg-card/60 px-8 py-20 text-center">
          <p className="text-lg font-semibold">{t('No saved products')}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-mute">{t('Tap the heart on any product to keep it here while you compare keyboards, mice or chairs.')}</p>
          <Link to="/shop" className="btn mt-6">{t('Browse the shop')}</Link>
        </div>
      ) : (
        <div className="mt-8"><Grid>{items.map((p) => <ProductCard key={p!.id} p={p!} />)}</Grid></div>
      )}
    </div>
  )
}
