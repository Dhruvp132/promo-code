import { describe, it, expect } from 'bun:test'
import { calculateBonus } from '../../src/calculation/calculateBonus'
import type { Coupon } from '../../src/domain/Coupon'

const base: Coupon = {
  id: '1', code: 'TEST', isActive: true,
  startDate: '2020-01-01T00:00:00Z', endDate: '2099-01-01T00:00:00Z',
  rewardType: 'bonus', appliesTo: ['xp'],
  globalUsageLimit: 0, globalUsageCount: 0,
  perUserLimit: 0, firstTimePurchaseOnly: false,
}

describe('calculateBonus', () => {
  it('percentage bonus rounds correctly', () => {
    const coupon: Coupon = { ...base, bonusType: 'percentage', bonusValue: 10 }
    expect(calculateBonus(coupon, 1000)).toBe(100)
  })

  it('fixed bonus floors fractional values', () => {
    const coupon: Coupon = { ...base, bonusType: 'fixed', bonusValue: 150.9 }
    expect(calculateBonus(coupon, 1000)).toBe(150)
  })

  it('returns 0 for discount coupons', () => {
    const coupon: Coupon = { ...base, rewardType: 'discount', discountType: 'percentage', discountValue: 10 }
    expect(calculateBonus(coupon, 1000)).toBe(0)
  })

  it('returns 0 when bonusValue is undefined', () => {
    const coupon: Coupon = { ...base, bonusType: 'percentage' }
    expect(calculateBonus(coupon, 1000)).toBe(0)
  })
})
