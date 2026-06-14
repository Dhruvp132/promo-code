import { Router } from 'express'
import type { StudioConfig } from '../../config.js'

export function analyticsRouter(config: StudioConfig): Router {
  const router = Router()

  router.get('/', async (_req, res) => {
    try {
      const coupons = await config.repository.listCoupons()
      const stats = await Promise.all(
        coupons.map(async coupon => ({
          id: coupon.id,
          code: coupon.code,
          rewardType: coupon.rewardType,
          isActive: coupon.isActive,
          globalUsageLimit: coupon.globalUsageLimit,
          globalUsageCount: coupon.globalUsageCount,
          redemptionCount: await config.repository.getRedemptionCount(coupon.id),
        }))
      )
      res.json({ success: true, data: stats })
    } catch (err) {
      res.status(500).json({ success: false, message: String(err) })
    }
  })

  return router
}
