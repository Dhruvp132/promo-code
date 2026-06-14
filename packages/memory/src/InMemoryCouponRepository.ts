import type {
  Coupon,
  CouponFilters,
  CouponRepository,
  CreateCouponInput,
  RedemptionInput,
} from '@promo/core'

export interface InMemorySeed<TCategory extends string = string> {
  coupons?: Coupon<TCategory>[]
  /** Pre-seeded total deposit per userId, used by `getUserTotalDeposit`. */
  userDeposits?: Record<string, number>
}

/**
 * Zero-dependency in-memory implementation of `CouponRepository`, intended
 * for local development, testing, and quick onboarding. Not for production
 * use (state is lost on restart and not shared across processes).
 */
export class InMemoryCouponRepository<TCategory extends string = string>
  implements CouponRepository<TCategory>
{
  private coupons = new Map<string, Coupon<TCategory>>()
  private redemptions: RedemptionInput[] = []
  private idempotencyKeys = new Set<string>()
  private userDeposits = new Map<string, number>()
  private nextId = 1

  constructor(seed: InMemorySeed<TCategory> = {}) {
    for (const coupon of seed.coupons ?? []) {
      this.coupons.set(coupon.id, { ...coupon })
      const idNum = Number(coupon.id)
      if (Number.isFinite(idNum) && idNum >= this.nextId) this.nextId = idNum + 1
    }
    for (const [userId, total] of Object.entries(seed.userDeposits ?? {})) {
      this.userDeposits.set(userId, total)
    }
  }

  async findByCode(code: string): Promise<Coupon<TCategory> | null> {
    const normalized = code.toUpperCase().trim()
    for (const coupon of this.coupons.values()) {
      if (coupon.code.toUpperCase() === normalized) return { ...coupon }
    }
    return null
  }

  async getRedemptionCount(couponId: string): Promise<number> {
    return this.redemptions.filter(r => r.couponId === couponId).length
  }

  async getUserRedemptionCount(couponId: string, userId: string): Promise<number> {
    return this.redemptions.filter(r => r.couponId === couponId && r.userId === userId).length
  }

  async getUserTotalDeposit(userId: string): Promise<number> {
    return this.userDeposits.get(userId) ?? 0
  }

  async recordSuccessfulRedemption(data: RedemptionInput): Promise<void> {
    if (data.idempotencyKey) {
      if (this.idempotencyKeys.has(data.idempotencyKey)) return
      this.idempotencyKeys.add(data.idempotencyKey)
    }

    const coupon = this.coupons.get(data.couponId)
    if (!coupon) throw new Error(`Coupon ${data.couponId} not found`)

    this.redemptions.push({ ...data })
    coupon.globalUsageCount += 1
  }

  async listCoupons(filters?: CouponFilters<TCategory>): Promise<Coupon<TCategory>[]> {
    let results = [...this.coupons.values()]
    if (filters?.isActive !== undefined) {
      results = results.filter(c => c.isActive === filters.isActive)
    }
    if (filters?.category !== undefined) {
      results = results.filter(c => c.appliesTo.includes(filters.category as TCategory))
    }
    if (filters?.search) {
      const search = filters.search.toUpperCase()
      results = results.filter(c => c.code.toUpperCase().includes(search))
    }
    return results.map(c => ({ ...c }))
  }

  async createCoupon(data: CreateCouponInput<TCategory>): Promise<Coupon<TCategory>> {
    const id = String(this.nextId++)
    const coupon: Coupon<TCategory> = { ...data, id, globalUsageCount: 0 }
    this.coupons.set(id, coupon)
    return { ...coupon }
  }

  async updateCoupon(id: string, data: Partial<CreateCouponInput<TCategory>>): Promise<Coupon<TCategory>> {
    const existing = this.coupons.get(id)
    if (!existing) throw new Error(`Coupon ${id} not found`)
    const updated: Coupon<TCategory> = { ...existing, ...data }
    this.coupons.set(id, updated)
    return { ...updated }
  }

  async deleteCoupon(id: string): Promise<void> {
    this.coupons.delete(id)
  }
}
