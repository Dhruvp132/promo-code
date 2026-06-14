import { describe, it, expect, mock } from 'bun:test'
import { validateCoupon } from '../../src/validation/validateCoupon'
import { CouponErrorCode } from '../../src/errors/codes'
import type { CouponRepository } from '../../src/domain/CouponRepository'
import type { Coupon } from '../../src/domain/Coupon'

const validCoupon: Coupon = {
  id: '1', code: 'SAVE20', isActive: true,
  startDate: '2020-01-01T00:00:00Z',
  endDate: '2099-01-01T00:00:00Z',
  rewardType: 'discount', discountType: 'percentage', discountValue: 20,
  appliesTo: ['coin'],
  globalUsageLimit: 0, globalUsageCount: 0,
  perUserLimit: 0, firstTimePurchaseOnly: false,
}

function makeRepo(overrides: Partial<CouponRepository> = {}): CouponRepository {
  return {
    findByCode: async () => validCoupon,
    getRedemptionCount: async () => 0,
    getUserRedemptionCount: async () => 0,
    getUserTotalDeposit: async () => 0,
    recordSuccessfulRedemption: async () => {},
    listCoupons: async () => [],
    createCoupon: async () => validCoupon,
    updateCoupon: async () => validCoupon,
    deleteCoupon: async () => {},
    ...overrides,
  }
}

describe('validateCoupon', () => {
  it('returns valid result with discountAmount for valid discount coupon', async () => {
    const result = await validateCoupon(makeRepo(), {
      code: 'SAVE20', userId: 'u1', purchaseType: 'coin', baseAmount: 5000,
    })
    expect(result.valid).toBe(true)
    if (result.valid) {
      expect(result.discountAmount).toBe(1000)
      expect(result.bonusValue).toBeNull()
    }
  })

  it('returns valid result with bonusValue for valid bonus coupon', async () => {
    const bonusCoupon: Coupon = {
      ...validCoupon, rewardType: 'bonus', bonusType: 'percentage', bonusValue: 10,
    }
    const result = await validateCoupon(makeRepo({ findByCode: async () => bonusCoupon }), {
      code: 'BONUS10', userId: 'u1', purchaseType: 'coin', baseAmount: 5000,
    })
    expect(result.valid).toBe(true)
    if (result.valid) {
      expect(result.discountAmount).toBe(0)
      expect(result.bonusValue).toBe(10)
      expect(result.bonusType).toBe('percentage')
    }
  })

  it('returns COUPON_NOT_FOUND when coupon does not exist', async () => {
    const result = await validateCoupon(makeRepo({ findByCode: async () => null }), {
      code: 'NOPE', userId: 'u1', purchaseType: 'coin', baseAmount: 5000,
    })
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.errorCode).toBe(CouponErrorCode.COUPON_NOT_FOUND)
  })

  it('returns COUPON_WRONG_CATEGORY when purchaseType not in appliesTo', async () => {
    const result = await validateCoupon(makeRepo(), {
      code: 'SAVE20', userId: 'u1', purchaseType: 'xp', baseAmount: 5000,
    })
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.errorCode).toBe(CouponErrorCode.COUPON_WRONG_CATEGORY)
  })

  it('returns USER_LIMIT_REACHED when user hit per-user limit', async () => {
    const limited: Coupon = { ...validCoupon, perUserLimit: 1 }
    const result = await validateCoupon(
      makeRepo({ findByCode: async () => limited, getUserRedemptionCount: async () => 1 }),
      { code: 'SAVE20', userId: 'u1', purchaseType: 'coin', baseAmount: 5000 },
    )
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.errorCode).toBe(CouponErrorCode.USER_LIMIT_REACHED)
  })

  it('returns FIRST_TIME_ONLY when user has prior deposits', async () => {
    const ftCoupon: Coupon = { ...validCoupon, firstTimePurchaseOnly: true }
    const result = await validateCoupon(
      makeRepo({ findByCode: async () => ftCoupon, getUserTotalDeposit: async () => 500 }),
      { code: 'FIRST', userId: 'u1', purchaseType: 'coin', baseAmount: 5000 },
    )
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.errorCode).toBe(CouponErrorCode.FIRST_TIME_ONLY)
  })

  it('passes through coupon metadata on success', async () => {
    const withMeta: Coupon = { ...validCoupon, metadata: { campaign: 'summer-sale' } }
    const result = await validateCoupon(makeRepo({ findByCode: async () => withMeta }), {
      code: 'SAVE20', userId: 'u1', purchaseType: 'coin', baseAmount: 5000,
    })
    expect(result.valid).toBe(true)
    if (result.valid) expect(result.coupon.metadata).toEqual({ campaign: 'summer-sale' })
  })
})
