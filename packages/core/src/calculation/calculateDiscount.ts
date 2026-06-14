import type { Coupon } from '../domain/Coupon'

export function calculateDiscount<TCategory extends string>(
  coupon: Coupon<TCategory>,
  baseAmount: number,
): number {
  if (coupon.rewardType !== 'discount') return 0
  if (coupon.discountType === 'percentage') {
    const pct = Math.min(coupon.discountValue ?? 0, 100)
    const raw = Math.round(baseAmount * (pct / 100))
    return coupon.maxDiscountCap != null ? Math.min(raw, coupon.maxDiscountCap) : raw
  }
  if (coupon.discountType === 'fixed') {
    return Math.min(coupon.discountValue ?? 0, baseAmount)
  }
  return 0
}
