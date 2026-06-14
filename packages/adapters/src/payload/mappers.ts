import type { Coupon } from '@promo/core'

export function payloadDocToCoupon<TCategory extends string>(doc: Record<string, unknown>): Coupon<TCategory> {
  const appliesTo = doc.appliesTo as string
  // Payload stores appliesTo as a single value: 'xp' | 'coin' | 'both'
  // We normalize to an array of TCategory values
  const appliesToArr: TCategory[] = appliesTo === 'both'
    ? (['xp', 'coin'] as unknown as TCategory[])
    : ([appliesTo] as unknown as TCategory[])

  const applicableCoinPackage = doc.applicableCoinPackage as number | { id: number } | null | undefined
  const applicableXpPackage = doc.applicableXpPackage as number | { id: number } | null | undefined
  const applicablePackageId = applicableCoinPackage != null
    ? String(typeof applicableCoinPackage === 'object' ? applicableCoinPackage.id : applicableCoinPackage)
    : applicableXpPackage != null
      ? String(typeof applicableXpPackage === 'object' ? applicableXpPackage.id : applicableXpPackage)
      : undefined

  return {
    id: String(doc.id),
    code: doc.code as string,
    isActive: (doc.isActive as boolean) ?? false,
    startDate: doc.startDate as string,
    endDate: doc.endDate as string,
    rewardType: doc.rewardType as 'discount' | 'bonus',
    discountType: doc.discountType as 'percentage' | 'fixed' | undefined,
    discountValue: doc.discountValue as number | undefined,
    bonusType: doc.bonusType as 'percentage' | 'fixed' | undefined,
    bonusValue: doc.bonusValue as number | undefined,
    appliesTo: appliesToArr,
    applicablePackageId,
    globalUsageLimit: (doc.globalUsageLimit as number) ?? 0,
    globalUsageCount: (doc.globalUsageCount as number) ?? 0,
    perUserLimit: (doc.perUserLimit as number) ?? 0,
    firstTimePurchaseOnly: (doc.firstTimePurchaseOnly as boolean) ?? false,
    maxDiscountCap: doc.maxDiscountCap as number | undefined,
    minimumPurchaseAmount: doc.minimumPurchaseAmount as number | undefined,
    metadata: doc.metadata as Record<string, unknown> | undefined,
  }
}
