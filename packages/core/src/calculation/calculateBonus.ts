import type { Coupon } from '../domain/Coupon'

export function calculateBonus<TCategory extends string>(
  coupon: Coupon<TCategory>,
  baseQuantity: number,
): number {
  if (coupon.rewardType !== 'bonus') return 0
  if (coupon.bonusType === 'percentage') {
    return Math.round(baseQuantity * ((coupon.bonusValue ?? 0) / 100))
  }
  if (coupon.bonusType === 'fixed') {
    return Math.floor(coupon.bonusValue ?? 0)
  }
  return 0
}
