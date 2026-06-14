// packages/studio/src/ui/src/App.tsx
import React, { useState } from 'react'
import CouponList from './pages/CouponList'
import CouponForm from './pages/CouponForm'
import Analytics from './pages/Analytics'

type Page = 'coupons' | 'new' | { edit: string } | 'analytics'

export default function App() {
  const [page, setPage] = useState<Page>('coupons')

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <nav style={{ display: 'flex', gap: 16, marginBottom: 24, borderBottom: '1px solid #eee', paddingBottom: 12 }}>
        <strong style={{ marginRight: 16 }}>Promo Studio</strong>
        <button onClick={() => setPage('coupons')}>Coupons</button>
        <button onClick={() => setPage('new')}>+ New Coupon</button>
        <button onClick={() => setPage('analytics')}>Analytics</button>
      </nav>

      {page === 'coupons' && <CouponList onEdit={id => setPage({ edit: id })} />}
      {page === 'new' && <CouponForm onSaved={() => setPage('coupons')} />}
      {typeof page === 'object' && 'edit' in page && (
        <CouponForm couponId={page.edit} onSaved={() => setPage('coupons')} />
      )}
      {page === 'analytics' && <Analytics />}
    </div>
  )
}
