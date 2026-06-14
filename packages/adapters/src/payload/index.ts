import type { BasePayload } from 'payload'
import type { CouponRepository, Coupon, RedemptionInput, CouponFilters, CreateCouponInput } from '@promo/core'
import { payloadDocToCoupon } from './mappers'

export class PayloadCouponRepository<TCategory extends string = string>
  implements CouponRepository<TCategory>
{
  constructor(private payload: BasePayload) {}

  async findByCode(code: string): Promise<Coupon<TCategory> | null> {
    const result = await this.payload.find({
      collection: 'coupon-codes',
      where: { code: { equals: code.toUpperCase().trim() } },
      limit: 1,
    })
    if (result.docs.length === 0) return null
    return payloadDocToCoupon<TCategory>(result.docs[0] as Record<string, unknown>)
  }

  async getRedemptionCount(couponId: string): Promise<number> {
    const result = await this.payload.count({
      collection: 'coupon-code-redemptions',
      where: { promoCode: { equals: couponId } },
    })
    return result.totalDocs
  }

  async getUserRedemptionCount(couponId: string, userId: string): Promise<number> {
    const result = await this.payload.count({
      collection: 'coupon-code-redemptions',
      where: {
        and: [
          { promoCode: { equals: couponId } },
          { user: { equals: userId } },
        ],
      },
    })
    return result.totalDocs
  }

  async getUserTotalDeposit(userId: string): Promise<number> {
    const result = await this.payload.find({
      collection: 'wallets',
      where: { user: { equals: userId } },
      limit: 1,
      overrideAccess: true,
    })
    const wallet = result.docs[0] as Record<string, unknown> | undefined
    return (wallet?.totalDeposit as number) ?? 0
  }

  async recordSuccessfulRedemption(data: RedemptionInput): Promise<void> {
    // Idempotency: if a redemption with this key already exists, treat as a
    // safe no-op (handles payment webhook retries/replays).
    if (data.idempotencyKey) {
      const existing = await this.payload.find({
        collection: 'coupon-code-redemptions',
        where: { idempotencyKey: { equals: data.idempotencyKey } },
        limit: 1,
      })
      if (existing.docs.length > 0) return
    }

    // NOTE: This pairs the redemption record with the usage-count increment.
    // Payload's Local API does not expose cross-collection transactions
    // uniformly across all DB adapters, so this is best-effort atomicity.
    // If your underlying Postgres/Mongo adapter supports transactions, wrap
    // both calls using Payload's `req.transactionID`.
    await this.payload.create({
      collection: 'coupon-code-redemptions',
      data: {
        promoCode: Number(data.couponId),
        user: Number(data.userId),
        payment: Number(data.paymentId),
        rewardType: data.rewardType,
        ...(data.rewardType === 'discount'
          ? { discountApplied: data.discountApplied }
          : { bonusApplied: data.bonusApplied }),
        redeemedAt: data.redeemedAt,
        ...(data.idempotencyKey ? { idempotencyKey: data.idempotencyKey } : {}),
        ...(data.metadata ? { metadata: data.metadata } : {}),
      },
    })

    const promo = await this.payload.findByID({
      collection: 'coupon-codes',
      id: data.couponId,
    })
    await this.payload.update({
      collection: 'coupon-codes',
      id: data.couponId,
      data: { globalUsageCount: ((promo.globalUsageCount as number) ?? 0) + 1 },
    })
  }

  async listCoupons(filters?: CouponFilters<TCategory>): Promise<Coupon<TCategory>[]> {
    const where: Record<string, unknown> = {}
    if (filters?.isActive !== undefined) where.isActive = { equals: filters.isActive }
    if (filters?.search) where.code = { like: filters.search }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await this.payload.find({
      collection: 'coupon-codes',
      where: where as any,
      limit: 100,
    })
    return result.docs.map(doc => payloadDocToCoupon<TCategory>(doc as Record<string, unknown>))
  }

  async createCoupon(data: CreateCouponInput<TCategory>): Promise<Coupon<TCategory>> {
    // Normalize appliesTo array back to Payload's single-value field
    let appliesToPayload: string
    if (data.appliesTo.includes('xp' as TCategory) && data.appliesTo.includes('coin' as TCategory)) {
      appliesToPayload = 'both'
    } else {
      appliesToPayload = data.appliesTo[0]
    }

    const doc = await this.payload.create({
      collection: 'coupon-codes',
      data: { ...data, appliesTo: appliesToPayload },
    })
    return payloadDocToCoupon<TCategory>(doc as Record<string, unknown>)
  }

  async updateCoupon(id: string, data: Partial<CreateCouponInput<TCategory>>): Promise<Coupon<TCategory>> {
    const updateData: Record<string, unknown> = { ...data }
    if (data.appliesTo) {
      updateData.appliesTo = data.appliesTo.includes('xp' as TCategory) && data.appliesTo.includes('coin' as TCategory)
        ? 'both'
        : data.appliesTo[0]
    }
    const doc = await this.payload.update({
      collection: 'coupon-codes',
      id,
      data: updateData,
    })
    return payloadDocToCoupon<TCategory>(doc as Record<string, unknown>)
  }

  async deleteCoupon(id: string): Promise<void> {
    await this.payload.delete({ collection: 'coupon-codes', id })
  }
}
