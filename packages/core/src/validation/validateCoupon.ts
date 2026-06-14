import type { CouponRepository } from '../domain/CouponRepository'
import type { Coupon } from '../domain/Coupon'
import type { ValidationResult } from '../domain/ValidationResult'
import { CouponErrorCode } from '../errors/codes'
import { COUPON_ERROR_MESSAGES } from '../errors/messages'
import { calculateDiscount } from '../calculation/calculateDiscount'
import { calculateBonus } from '../calculation/calculateBonus'
import {
  checkExists, checkActive, checkStartDate, checkEndDate,
  checkCategory, checkPackage, checkMinimumPurchase,
  checkGlobalLimit, checkUserLimit, checkFirstTimeOnly,
} from './rules'

interface ValidateParams<TCategory extends string> {
  code: string
  userId: string
  purchaseType: TCategory
  baseAmount: number
  packageId?: string
}

export interface CustomValidatorContext<TCategory extends string> {
  coupon: Coupon<TCategory>
  params: ValidateParams<TCategory>
  discountAmount: number
  bonusValue: number | null
  bonusType: 'percentage' | 'fixed' | null
}

export type CustomValidatorResult =
  | { valid: true }
  | { valid: false; errorCode: string }

export type CustomValidator<TCategory extends string> = (
  ctx: CustomValidatorContext<TCategory>,
) => Promise<CustomValidatorResult>

export interface ValidateCouponOptions<TCategory extends string> {
  /** Run after core validation rules pass. Executed in order, fail-fast. */
  customValidators?: CustomValidator<TCategory>[]
}

function fail(errorCode: CouponErrorCode): { valid: false; errorCode: CouponErrorCode; message: string } {
  return { valid: false, errorCode, message: COUPON_ERROR_MESSAGES[errorCode] }
}

export async function validateCoupon<TCategory extends string>(
  repo: CouponRepository<TCategory>,
  params: ValidateParams<TCategory>,
  options?: ValidateCouponOptions<TCategory>,
): Promise<ValidationResult<TCategory>> {
  const { code, userId, purchaseType, baseAmount, packageId } = params

  const coupon = await repo.findByCode(code.toUpperCase().trim())

  const existsErr = checkExists(coupon)
  if (existsErr) return fail(existsErr)

  // coupon is non-null past this point
  const c = coupon!
  const now = new Date()

  const checks: (CouponErrorCode | null)[] = [
    checkActive(c),
    checkStartDate(c, now),
    checkEndDate(c, now),
    checkCategory(c, purchaseType),
    checkPackage(c, packageId),
    checkMinimumPurchase(c, baseAmount),
    checkGlobalLimit(c),
  ]

  for (const err of checks) {
    if (err) return fail(err)
  }

  // Async checks
  const userRedemptions = await repo.getUserRedemptionCount(c.id, userId)
  const userLimitErr = checkUserLimit(c, userRedemptions)
  if (userLimitErr) return fail(userLimitErr)

  const totalDeposit = await repo.getUserTotalDeposit(userId)
  const firstTimeErr = checkFirstTimeOnly(c, totalDeposit)
  if (firstTimeErr) return fail(firstTimeErr)

  const discountAmount = calculateDiscount(c, baseAmount)
  const bonusValue = c.rewardType === 'bonus' ? (c.bonusValue ?? null) : null
  const bonusType = c.rewardType === 'bonus' ? (c.bonusType ?? null) : null

  if (options?.customValidators?.length) {
    const ctx: CustomValidatorContext<TCategory> = { coupon: c, params, discountAmount, bonusValue, bonusType }
    for (const validator of options.customValidators) {
      const result = await validator(ctx)
      if (!result.valid) {
        return {
          valid: false,
          errorCode: result.errorCode,
          message: COUPON_ERROR_MESSAGES[result.errorCode as CouponErrorCode] ?? 'Validation failed',
        }
      }
    }
  }

  return { valid: true, coupon: c, discountAmount, bonusValue, bonusType }
}
