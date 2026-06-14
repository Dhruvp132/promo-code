// packages/core/src/domain/Coupon.ts

export interface Coupon<TCategory extends string = string> {
  id: string
  code: string
  isActive: boolean
  startDate: string            // ISO 8601
  endDate: string              // ISO 8601
  rewardType: 'discount' | 'bonus'
  discountType?: 'percentage' | 'fixed'
  discountValue?: number       // percentage: 0–100, fixed: cents
  bonusType?: 'percentage' | 'fixed'
  bonusValue?: number
  appliesTo: TCategory[]
  applicablePackageId?: string
  globalUsageLimit: number     // 0 = unlimited
  globalUsageCount: number
  perUserLimit: number         // 0 = unlimited
  firstTimePurchaseOnly: boolean
  maxDiscountCap?: number      // optional cents cap on percentage discounts
  minimumPurchaseAmount?: number
  metadata?: Record<string, unknown>
}

export interface RedemptionInput {
  couponId: string
  userId: string
  paymentId: string
  rewardType: 'discount' | 'bonus'
  discountApplied?: number
  bonusApplied?: number
  redeemedAt: string           // ISO 8601
  idempotencyKey?: string
  metadata?: Record<string, unknown>
}

export interface CouponFilters<TCategory extends string = string> {
  isActive?: boolean
  category?: TCategory
  search?: string
}

export interface CreateCouponInput<TCategory extends string = string> {
  code: string
  isActive: boolean
  startDate: string
  endDate: string
  rewardType: 'discount' | 'bonus'
  discountType?: 'percentage' | 'fixed'
  discountValue?: number
  bonusType?: 'percentage' | 'fixed'
  bonusValue?: number
  appliesTo: TCategory[]
  applicablePackageId?: string
  globalUsageLimit: number
  perUserLimit: number
  firstTimePurchaseOnly: boolean
  maxDiscountCap?: number
  minimumPurchaseAmount?: number
  metadata?: Record<string, unknown>
}

// --- Optional reservation API types (enterprise/high-concurrency mode) ---
// Reference shapes for adapters that implement the optional reservation
// methods on CouponRepository. Not used by @promo/adapters or @promo/memory.
export type ReservationStatus = 'pending' | 'confirmed' | 'released' | 'expired'

export interface ReservationResult {
  reservationId: string
  couponId: string
  userId: string
  status: ReservationStatus
  expiresAt: string // ISO 8601
}

/** Documentation-only reference schema for an optional `coupon_reservations` table/collection. */
export interface CouponReservationRecord {
  id: string
  couponId: string
  userId: string
  expiresAt: string
  status: ReservationStatus
  paymentId?: string
  createdAt: string
}
