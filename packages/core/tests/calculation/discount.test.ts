import { describe, it, expect } from 'bun:test'
import { calculateDiscount } from '../../src/calculation/calculateDiscount'
import type { Coupon } from '../../src/domain/Coupon'

const base: Coupon = {
  id: '1', code: 'TEST', isActive: true,
  startDate: '2020-01-01T00:00:00Z', endDate: '2099-01-01T00:00:00Z',
  rewardType: 'discount', appliesTo: ['coin'],
  globalUsageLimit: 0, globalUsageCount: 0,
  perUserLimit: 0, firstTimePurchaseOnly: false,
}

describe('calculateDiscount', () => {
  it('percentage discount rounds correctly', () => {
    const coupon: Coupon = { ...base, discountType: 'percentage', discountValue: 20 }
    expect(calculateDiscount(coupon, 5000)).toBe(1000)
  })

  it('percentage discount is capped by maxDiscountCap', () => {
    const coupon: Coupon = { ...base, discountType: 'percentage', discountValue: 50, maxDiscountCap: 500 }
    expect(calculateDiscount(coupon, 5000)).toBe(500)
  })

  it('fixed discount cannot exceed baseAmount', () => {
    const coupon: Coupon = { ...base, discountType: 'fixed', discountValue: 9999 }
    expect(calculateDiscount(coupon, 5000)).toBe(5000)
  })

  it('fixed discount returns exact value when under baseAmount', () => {
    const coupon: Coupon = { ...base, discountType: 'fixed', discountValue: 100 }
    expect(calculateDiscount(coupon, 5000)).toBe(100)
  })

  it('returns 0 for bonus coupons', () => {
    const coupon: Coupon = { ...base, rewardType: 'bonus', bonusType: 'percentage', bonusValue: 10 }
    expect(calculateDiscount(coupon, 5000)).toBe(0)
  })
})
