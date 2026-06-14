import { describe, it, expect } from 'bun:test'
import { validateCoupon, CouponErrorCode } from '@promo/core'
import type { Coupon } from '@promo/core'
import { InMemoryCouponRepository } from '../src/InMemoryCouponRepository'

function makeCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: '1', code: 'SAVE20', isActive: true,
    startDate: '2020-01-01T00:00:00Z',
    endDate: '2099-01-01T00:00:00Z',
    rewardType: 'discount', discountType: 'percentage', discountValue: 20,
    appliesTo: ['coin'],
    globalUsageLimit: 0, globalUsageCount: 0,
    perUserLimit: 0, firstTimePurchaseOnly: false,
    ...overrides,
  }
}

describe('InMemoryCouponRepository — CRUD', () => {
  it('round-trips create, find, update, delete', async () => {
    const repo = new InMemoryCouponRepository()

    const created = await repo.createCoupon({
      code: 'NEW10', isActive: true,
      startDate: '2020-01-01T00:00:00Z', endDate: '2099-01-01T00:00:00Z',
      rewardType: 'discount', discountType: 'percentage', discountValue: 10,
      appliesTo: ['coin'], globalUsageLimit: 0, perUserLimit: 0, firstTimePurchaseOnly: false,
    })
    expect(created.id).toBeTruthy()

    const found = await repo.findByCode('new10')
    expect(found?.id).toBe(created.id)

    const updated = await repo.updateCoupon(created.id, { discountValue: 15 })
    expect(updated.discountValue).toBe(15)

    await repo.deleteCoupon(created.id)
    expect(await repo.findByCode('NEW10')).toBeNull()
  })
})

describe('InMemoryCouponRepository — redemptions', () => {
  it('records redemptions and increments usage/redemption counts', async () => {
    const repo = new InMemoryCouponRepository({ coupons: [makeCoupon()] })

    await repo.recordSuccessfulRedemption({
      couponId: '1', userId: 'u1', paymentId: 'p1',
      rewardType: 'discount', discountApplied: 1000, redeemedAt: new Date().toISOString(),
    })

    expect(await repo.getRedemptionCount('1')).toBe(1)
    expect(await repo.getUserRedemptionCount('1', 'u1')).toBe(1)
    const coupon = await repo.findByCode('SAVE20')
    expect(coupon?.globalUsageCount).toBe(1)
  })

  it('treats repeated idempotency keys as a no-op (webhook replay safety)', async () => {
    const repo = new InMemoryCouponRepository({ coupons: [makeCoupon()] })
    const redemption = {
      couponId: '1', userId: 'u1', paymentId: 'p1',
      rewardType: 'discount' as const, discountApplied: 1000,
      redeemedAt: new Date().toISOString(), idempotencyKey: 'evt_123',
    }

    await repo.recordSuccessfulRedemption(redemption)
    await repo.recordSuccessfulRedemption(redemption)

    expect(await repo.getRedemptionCount('1')).toBe(1)
    const coupon = await repo.findByCode('SAVE20')
    expect(coupon?.globalUsageCount).toBe(1)
  })

  it('stays consistent under concurrent redemptions up to the usage limit', async () => {
    const repo = new InMemoryCouponRepository({
      coupons: [makeCoupon({ globalUsageLimit: 5 })],
    })

    await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        repo.recordSuccessfulRedemption({
          couponId: '1', userId: `u${i}`, paymentId: `p${i}`,
          rewardType: 'discount', discountApplied: 1000,
          redeemedAt: new Date().toISOString(), idempotencyKey: `evt_${i}`,
        }),
      ),
    )

    const coupon = await repo.findByCode('SAVE20')
    expect(coupon?.globalUsageCount).toBe(5)
    expect(await repo.getRedemptionCount('1')).toBe(5)
  })
})

describe('InMemoryCouponRepository — validateCoupon integration', () => {
  it('validates a redeemable coupon end-to-end', async () => {
    const repo = new InMemoryCouponRepository({ coupons: [makeCoupon()] })
    const result = await validateCoupon(repo, {
      code: 'SAVE20', userId: 'u1', purchaseType: 'coin', baseAmount: 5000,
    })
    expect(result.valid).toBe(true)
    if (result.valid) expect(result.discountAmount).toBe(1000)
  })

  it('rejects once the global usage limit is reached', async () => {
    const repo = new InMemoryCouponRepository({
      coupons: [makeCoupon({ globalUsageLimit: 1, globalUsageCount: 1 })],
    })
    const result = await validateCoupon(repo, {
      code: 'SAVE20', userId: 'u1', purchaseType: 'coin', baseAmount: 5000,
    })
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.errorCode).toBe(CouponErrorCode.GLOBAL_LIMIT_REACHED)
  })
})
