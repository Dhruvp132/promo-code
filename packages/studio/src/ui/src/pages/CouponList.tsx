// packages/studio/src/ui/src/pages/CouponList.tsx
import React, { useEffect, useState } from 'react'

interface Coupon { id: string; code: string; rewardType: string; isActive: boolean; endDate: string; appliesTo: string[] }

export default function CouponList({ onEdit }: { onEdit: (id: string) => void }) {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/coupons')
      .then(r => r.json())
      .then(data => { setCoupons(data.data); setLoading(false) })
  }, [])

  const toggleActive = async (id: string, current: boolean) => {
    await fetch(`/api/coupons/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !current }),
    })
    setCoupons(cs => cs.map(c => c.id === id ? { ...c, isActive: !current } : c))
  }

  const deleteCoupon = async (id: string) => {
    if (!confirm('Delete this coupon?')) return
    await fetch(`/api/coupons/${id}`, { method: 'DELETE' })
    setCoupons(cs => cs.filter(c => c.id !== id))
  }

  if (loading) return <p>Loading...</p>

  return (
    <div>
      <h2>Coupons ({coupons.length})</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #eee' }}>
            <th style={{ textAlign: 'left', padding: 8 }}>Code</th>
            <th style={{ textAlign: 'left', padding: 8 }}>Type</th>
            <th style={{ textAlign: 'left', padding: 8 }}>Applies To</th>
            <th style={{ textAlign: 'left', padding: 8 }}>Expires</th>
            <th style={{ textAlign: 'left', padding: 8 }}>Status</th>
            <th style={{ textAlign: 'left', padding: 8 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {coupons.map(c => (
            <tr key={c.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
              <td style={{ padding: 8 }}><strong>{c.code}</strong></td>
              <td style={{ padding: 8 }}>{c.rewardType}</td>
              <td style={{ padding: 8 }}>{c.appliesTo.join(', ')}</td>
              <td style={{ padding: 8 }}>{new Date(c.endDate).toLocaleDateString()}</td>
              <td style={{ padding: 8 }}>
                <span style={{ color: c.isActive ? 'green' : 'red' }}>
                  {c.isActive ? 'Active' : 'Inactive'}
                </span>
              </td>
              <td style={{ padding: 8, display: 'flex', gap: 8 }}>
                <button onClick={() => onEdit(c.id)}>Edit</button>
                <button onClick={() => toggleActive(c.id, c.isActive)}>
                  {c.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button onClick={() => deleteCoupon(c.id)} style={{ color: 'red' }}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
