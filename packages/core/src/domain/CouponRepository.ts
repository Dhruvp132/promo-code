// packages/core/src/domain/CouponRepository.ts
import type { Coupon, RedemptionInput, CouponFilters, CreateCouponInput, ReservationResult } from './Coupon'

export interface CouponRepository<TCategory extends string = string> {
  findByCode(code: string): Promise<Coupon<TCategory> | null>
  getRedemptionCount(couponId: string): Promise<number>
  getUserRedemptionCount(couponId: string, userId: string): Promise<number>
  getUserTotalDeposit(userId: string): Promise<number>
  /** Atomically persists the redemption record and increments the coupon's usage count. */
  recordSuccessfulRedemption(data: RedemptionInput): Promise<void>
  listCoupons(filters?: CouponFilters<TCategory>): Promise<Coupon<TCategory>[]>
  createCoupon(data: CreateCouponInput<TCategory>): Promise<Coupon<TCategory>>
  updateCoupon(id: string, data: Partial<CreateCouponInput<TCategory>>): Promise<Coupon<TCategory>>
  deleteCoupon(id: string): Promise<void>

  // --- Optional reservation API (enterprise/high-concurrency mode) ---
  // Implement these ONLY if you need atomic reservation to prevent
  // oversubscription on globally-limited coupons under concurrent load.
  // Not implemented by @promo/adapters or @promo/memory in this release.
  reserveCouponUsage?(couponId: string, userId: string): Promise<ReservationResult>
  confirmCouponUsage?(reservationId: string, paymentId: string): Promise<void>
  releaseCouponReservation?(reservationId: string): Promise<void>
}
