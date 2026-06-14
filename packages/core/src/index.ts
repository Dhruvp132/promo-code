// packages/core/src/index.ts
export type {
  Coupon,
  RedemptionInput,
  CouponFilters,
  CreateCouponInput,
  ReservationResult,
  ReservationStatus,
  CouponReservationRecord,
} from './domain/Coupon'
export type { ValidationResult } from './domain/ValidationResult'
export type { CouponRepository } from './domain/CouponRepository'
export { CouponErrorCode } from './errors/codes'
export { COUPON_ERROR_MESSAGES } from './errors/messages'
export { validateCoupon } from './validation/validateCoupon'
export type {
  ValidateCouponOptions,
  CustomValidator,
  CustomValidatorContext,
  CustomValidatorResult,
} from './validation/validateCoupon'
export { calculateDiscount } from './calculation/calculateDiscount'
export { calculateBonus } from './calculation/calculateBonus'
