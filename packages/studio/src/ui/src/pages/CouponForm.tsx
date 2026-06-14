// packages/studio/src/ui/src/pages/CouponForm.tsx
import React, { useEffect, useState } from 'react'

interface Props { couponId?: string; onSaved: () => void }

const emptyForm = {
  code: '', isActive: true, startDate: '', endDate: '',
  rewardType: 'discount', discountType: 'percentage', discountValue: '',
  bonusType: '', bonusValue: '',
  appliesTo: [] as string[], globalUsageLimit: 0, perUserLimit: 0,
  firstTimePurchaseOnly: false,
}

export default function CouponForm({ couponId, onSaved }: Props) {
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!couponId) return
    fetch(`/api/coupons/${couponId}`)
      .then(r => r.json())
      .then(data => setForm({ ...emptyForm, ...data.data }))
  }, [couponId])

  const set = (key: string, value: unknown) => setForm(f => ({ ...f, [key]: value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    const body = {
      ...form,
      discountValue: form.discountValue ? Number(form.discountValue) : undefined,
      bonusValue: form.bonusValue ? Number(form.bonusValue) : undefined,
    }
    const url = couponId ? `/api/coupons/${couponId}` : '/api/coupons'
    const method = couponId ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (data.success) {
      onSaved()
    } else {
      setError(data.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 480 }}>
      <h2>{couponId ? 'Edit Coupon' : 'New Coupon'}</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <label>Code <input value={form.code} onChange={e => set('code', e.target.value.toUpperCase())} required /></label>
      <label>Start Date <input type="datetime-local" value={form.startDate} onChange={e => set('startDate', e.target.value)} required /></label>
      <label>End Date <input type="datetime-local" value={form.endDate} onChange={e => set('endDate', e.target.value)} required /></label>

      <label>Reward Type
        <select value={form.rewardType} onChange={e => set('rewardType', e.target.value)}>
          <option value="discount">Discount</option>
          <option value="bonus">Bonus</option>
        </select>
      </label>

      {form.rewardType === 'discount' && <>
        <label>Discount Type
          <select value={form.discountType} onChange={e => set('discountType', e.target.value)}>
            <option value="percentage">Percentage</option>
            <option value="fixed">Fixed (cents)</option>
          </select>
        </label>
        <label>Discount Value <input type="number" value={form.discountValue} onChange={e => set('discountValue', e.target.value)} required /></label>
      </>}

      {form.rewardType === 'bonus' && <>
        <label>Bonus Type
          <select value={form.bonusType} onChange={e => set('bonusType', e.target.value)}>
            <option value="percentage">Percentage</option>
            <option value="fixed">Fixed</option>
          </select>
        </label>
        <label>Bonus Value <input type="number" value={form.bonusValue} onChange={e => set('bonusValue', e.target.value)} required /></label>
      </>}

      <label>Global Usage Limit (0=unlimited) <input type="number" value={form.globalUsageLimit} onChange={e => set('globalUsageLimit', Number(e.target.value))} /></label>
      <label>Per User Limit (0=unlimited) <input type="number" value={form.perUserLimit} onChange={e => set('perUserLimit', Number(e.target.value))} /></label>
      <label><input type="checkbox" checked={form.firstTimePurchaseOnly} onChange={e => set('firstTimePurchaseOnly', e.target.checked)} /> First Time Purchase Only</label>
      <label><input type="checkbox" checked={form.isActive} onChange={e => set('isActive', e.target.checked)} /> Active</label>

      <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Coupon'}</button>
    </form>
  )
}
