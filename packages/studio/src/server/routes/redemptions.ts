import { Router } from 'express'
import type { StudioConfig } from '../../config.js'

export function redemptionsRouter(_config: StudioConfig): Router {
  const router = Router()

  router.get('/', async (_req, res) => {
    res.json({ success: true, data: [], message: 'Implement listRedemptions in your CouponRepository to populate this.' })
  })

  return router
}
