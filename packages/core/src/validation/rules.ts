import type { Coupon } from '../domain/Coupon'
import { CouponErrorCode } from '../errors/codes'

export function checkExists<TCategory extends string>(
  coupon: Coupon<TCategory> | null,
): CouponErrorCode | null {
  return coupon === null ? CouponErrorCode.COUPON_NOT_FOUND : null
}

export function checkActive<TCategory extends string>(
  coupon: Coupon<TCategory>,
): CouponErrorCode | null {
  return !coupon.isActive ? CouponErrorCode.COUPON_INACTIVE : null
}

export function checkStartDate<TCategory extends string>(
  coupon: Coupon<TCategory>,
  now: Date,
): CouponErrorCode | null {
  return now < new Date(coupon.startDate) ? CouponErrorCode.COUPON_NOT_YET_VALID : null
}

export function checkEndDate<TCategory extends string>(
  coupon: Coupon<TCategory>,
  now: Date,
): CouponErrorCode | null {
  return now > new Date(coupon.endDate) ? CouponErrorCode.COUPON_EXPIRED : null
}

export function checkCategory<TCategory extends string>(
  coupon: Coupon<TCategory>,
  purchaseType: TCategory,
): CouponErrorCode | null {
  return !coupon.appliesTo.includes(purchaseType) ? CouponErrorCode.COUPON_WRONG_CATEGORY : null
}

export function checkPackage<TCategory extends string>(
  coupon: Coupon<TCategory>,
  packageId?: string,
): CouponErrorCode | null {
  if (!coupon.applicablePackageId) return null
  if (!packageId) return CouponErrorCode.COUPON_WRONG_PACKAGE
  return coupon.applicablePackageId !== packageId ? CouponErrorCode.COUPON_WRONG_PACKAGE : null
}

export function checkMinimumPurchase<TCategory extends string>(
  coupon: Coupon<TCategory>,
  baseAmount: number,
): CouponErrorCode | null {
  if (coupon.minimumPurchaseAmount == null) return null
  return baseAmount < coupon.minimumPurchaseAmount ? CouponErrorCode.MINIMUM_PURCHASE_NOT_MET : null
}

export function checkGlobalLimit<TCategory extends string>(
  coupon: Coupon<TCategory>,
): CouponErrorCode | null {
  if (coupon.globalUsageLimit === 0) return null
  return coupon.globalUsageCount >= coupon.globalUsageLimit ? CouponErrorCode.GLOBAL_LIMIT_REACHED : null
}

export function checkUserLimit<TCategory extends string>(
  coupon: Coupon<TCategory>,
  userRedemptionCount: number,
): CouponErrorCode | null {
  if (coupon.perUserLimit === 0) return null
  return userRedemptionCount >= coupon.perUserLimit ? CouponErrorCode.USER_LIMIT_REACHED : null
}

export function checkFirstTimeOnly<TCategory extends string>(
  coupon: Coupon<TCategory>,
  totalDeposit: number,
): CouponErrorCode | null {
  if (!coupon.firstTimePurchaseOnly) return null
  return totalDeposit > 0 ? CouponErrorCode.FIRST_TIME_ONLY : null
}
