import { describe, it, expect } from 'bun:test'
import {
  checkExists, checkActive, checkStartDate, checkEndDate,
  checkCategory, checkPackage, checkMinimumPurchase,
  checkGlobalLimit, checkUserLimit, checkFirstTimeOnly,
} from '../../src/validation/rules'
import { CouponErrorCode } from '../../src/errors/codes'
import type { Coupon } from '../../src/domain/Coupon'

const now = new Date('2026-06-11T12:00:00Z')

const validCoupon: Coupon = {
  id: '1', code: 'TEST', isActive: true,
  startDate: '2026-01-01T00:00:00Z',
  endDate: '2099-01-01T00:00:00Z',
  rewardType: 'discount', discountType: 'percentage', discountValue: 10,
  appliesTo: ['coin'],
  globalUsageLimit: 0, globalUsageCount: 0,
  perUserLimit: 0, firstTimePurchaseOnly: false,
}

describe('checkExists', () => {
  it('returns COUPON_NOT_FOUND when null', () => {
    expect(checkExists(null)).toBe(CouponErrorCode.COUPON_NOT_FOUND)
  })
  it('returns null when coupon exists', () => {
    expect(checkExists(validCoupon)).toBeNull()
  })
})

describe('checkActive', () => {
  it('returns COUPON_INACTIVE when isActive false', () => {
    expect(checkActive({ ...validCoupon, isActive: false })).toBe(CouponErrorCode.COUPON_INACTIVE)
  })
  it('returns null when active', () => {
    expect(checkActive(validCoupon)).toBeNull()
  })
})

describe('checkStartDate', () => {
  it('returns COUPON_NOT_YET_VALID when now < startDate', () => {
    const future = new Date('2030-01-01T00:00:00Z')
    expect(checkStartDate({ ...validCoupon, startDate: future.toISOString() }, now)).toBe(CouponErrorCode.COUPON_NOT_YET_VALID)
  })
  it('returns null when now >= startDate', () => {
    expect(checkStartDate(validCoupon, now)).toBeNull()
  })
})

describe('checkEndDate', () => {
  it('returns COUPON_EXPIRED when now > endDate', () => {
    const past = new Date('2020-01-01T00:00:00Z')
    expect(checkEndDate({ ...validCoupon, endDate: past.toISOString() }, now)).toBe(CouponErrorCode.COUPON_EXPIRED)
  })
  it('returns null when now <= endDate', () => {
    expect(checkEndDate(validCoupon, now)).toBeNull()
  })
})

describe('checkCategory', () => {
  it('returns COUPON_WRONG_CATEGORY when purchaseType not in appliesTo', () => {
    expect(checkCategory(validCoupon, 'xp')).toBe(CouponErrorCode.COUPON_WRONG_CATEGORY)
  })
  it('returns null when purchaseType in appliesTo', () => {
    expect(checkCategory(validCoupon, 'coin')).toBeNull()
  })
})

describe('checkPackage', () => {
  it('returns COUPON_WRONG_PACKAGE when package restricted and does not match', () => {
    const restricted = { ...validCoupon, applicablePackageId: 'pkg-1' }
    expect(checkPackage(restricted, 'pkg-2')).toBe(CouponErrorCode.COUPON_WRONG_PACKAGE)
  })
  it('returns null when no package restriction', () => {
    expect(checkPackage(validCoupon, 'pkg-2')).toBeNull()
  })
  it('returns null when packageId matches', () => {
    const restricted = { ...validCoupon, applicablePackageId: 'pkg-1' }
    expect(checkPackage(restricted, 'pkg-1')).toBeNull()
  })
})

describe('checkMinimumPurchase', () => {
  it('returns MINIMUM_PURCHASE_NOT_MET when below minimum', () => {
    const c = { ...validCoupon, minimumPurchaseAmount: 1000 }
    expect(checkMinimumPurchase(c, 500)).toBe(CouponErrorCode.MINIMUM_PURCHASE_NOT_MET)
  })
  it('returns null when no minimum set', () => {
    expect(checkMinimumPurchase(validCoupon, 100)).toBeNull()
  })
  it('returns null when amount meets minimum', () => {
    const c = { ...validCoupon, minimumPurchaseAmount: 500 }
    expect(checkMinimumPurchase(c, 500)).toBeNull()
  })
})

describe('checkGlobalLimit', () => {
  it('returns GLOBAL_LIMIT_REACHED when count >= limit', () => {
    const c = { ...validCoupon, globalUsageLimit: 10, globalUsageCount: 10 }
    expect(checkGlobalLimit(c)).toBe(CouponErrorCode.GLOBAL_LIMIT_REACHED)
  })
  it('returns null when limit is 0 (unlimited)', () => {
    expect(checkGlobalLimit(validCoupon)).toBeNull()
  })
  it('returns null when under limit', () => {
    const c = { ...validCoupon, globalUsageLimit: 10, globalUsageCount: 5 }
    expect(checkGlobalLimit(c)).toBeNull()
  })
})

describe('checkUserLimit', () => {
  it('returns USER_LIMIT_REACHED when user redemptions >= perUserLimit', () => {
    const c = { ...validCoupon, perUserLimit: 2 }
    expect(checkUserLimit(c, 2)).toBe(CouponErrorCode.USER_LIMIT_REACHED)
  })
  it('returns null when perUserLimit is 0 (unlimited)', () => {
    expect(checkUserLimit(validCoupon, 999)).toBeNull()
  })
})

describe('checkFirstTimeOnly', () => {
  it('returns FIRST_TIME_ONLY when firstTimePurchaseOnly and totalDeposit > 0', () => {
    const c = { ...validCoupon, firstTimePurchaseOnly: true }
    expect(checkFirstTimeOnly(c, 100)).toBe(CouponErrorCode.FIRST_TIME_ONLY)
  })
  it('returns null when not firstTimePurchaseOnly', () => {
    expect(checkFirstTimeOnly(validCoupon, 999)).toBeNull()
  })
  it('returns null when totalDeposit is 0', () => {
    const c = { ...validCoupon, firstTimePurchaseOnly: true }
    expect(checkFirstTimeOnly(c, 0)).toBeNull()
  })
})
