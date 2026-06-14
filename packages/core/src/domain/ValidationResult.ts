// packages/core/src/domain/ValidationResult.ts
import type { Coupon } from './Coupon'
import type { CouponErrorCode } from '../errors/codes'

export type ValidationResult<TCategory extends string = string> =
  | {
      valid: true
      coupon: Coupon<TCategory>
      discountAmount: number
      bonusValue: number | null
      bonusType: 'percentage' | 'fixed' | null
    }
  | {
      valid: false
      errorCode: CouponErrorCode | (string & {})
      message: string
    }
