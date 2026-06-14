import { describe, it, expect } from 'bun:test'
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

const params = { code: 'SAVE20', userId: 'u1', purchaseType: 'coin' as const, baseAmount: 5000 }

describe('validateCoupon — customValidators', () => {
  it('stays valid when a custom validator passes', async () => {
    const result = await validateCoupon(makeRepo(), params, {
      customValidators: [async () => ({ valid: true })],
    })
    expect(result.valid).toBe(true)
  })

  it('returns the custom error code when a validator fails', async () => {
    const result = await validateCoupon(makeRepo(), params, {
      customValidators: [async () => ({ valid: false, errorCode: 'CUSTOM_RULE' })],
    })
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.errorCode).toBe('CUSTOM_RULE')
  })

  it('fails fast and does not call later validators', async () => {
    let secondCalled = false
    const result = await validateCoupon(makeRepo(), params, {
      customValidators: [
        async () => ({ valid: false, errorCode: 'CUSTOM_RULE' }),
        async () => {
          secondCalled = true
          return { valid: true }
        },
      ],
    })
    expect(result.valid).toBe(false)
    expect(secondCalled).toBe(false)
  })

  it('awaits async validators and passes context through', async () => {
    const result = await validateCoupon(makeRepo(), params, {
      customValidators: [
        async (ctx) => {
          await Promise.resolve()
          return ctx.discountAmount === 1000 ? { valid: true } : { valid: false, errorCode: 'CUSTOM_RULE' }
        },
      ],
    })
    expect(result.valid).toBe(true)
  })

  it('falls back to a generic message for unknown error codes', async () => {
    const result = await validateCoupon(makeRepo(), params, {
      customValidators: [async () => ({ valid: false, errorCode: 'CUSTOM_RULE' })],
    })
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.message).toBe('Validation failed')
  })

  it('runs after core validation rules (core failure takes precedence)', async () => {
    const result = await validateCoupon(makeRepo({ findByCode: async () => null }), params, {
      customValidators: [async () => ({ valid: false, errorCode: 'CUSTOM_RULE' })],
    })
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.errorCode).toBe(CouponErrorCode.COUPON_NOT_FOUND)
  })
})
