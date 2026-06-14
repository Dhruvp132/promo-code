import { CouponErrorCode } from './codes'

export const COUPON_ERROR_MESSAGES: Record<CouponErrorCode, string> = {
  [CouponErrorCode.COUPON_NOT_FOUND]: 'Invalid coupon code',
  [CouponErrorCode.COUPON_INACTIVE]: 'This coupon is no longer active',
  [CouponErrorCode.COUPON_NOT_YET_VALID]: 'This coupon is not yet valid',
  [CouponErrorCode.COUPON_EXPIRED]: 'This coupon has expired',
  [CouponErrorCode.COUPON_WRONG_CATEGORY]: 'This coupon does not apply to this purchase type',
  [CouponErrorCode.COUPON_WRONG_PACKAGE]: 'Coupon is not valid for this package',
  [CouponErrorCode.MINIMUM_PURCHASE_NOT_MET]: 'Minimum purchase amount not met',
  [CouponErrorCode.GLOBAL_LIMIT_REACHED]: 'This coupon has reached its usage limit',
  [CouponErrorCode.USER_LIMIT_REACHED]: 'You have already used this coupon the maximum number of times',
  [CouponErrorCode.FIRST_TIME_ONLY]: 'This coupon is only available for first-time purchases',
}
