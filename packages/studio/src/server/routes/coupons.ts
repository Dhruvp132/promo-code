import { Router } from 'express'
import type { StudioConfig } from '../../config.js'

export function couponsRouter(config: StudioConfig): Router {
  const router = Router()

  router.get('/', async (req, res) => {
    try {
      const { isActive, search } = req.query
      const filters = {
        ...(isActive !== undefined && { isActive: isActive === 'true' }),
        ...(search && { search: String(search) }),
      }
      const coupons = await config.repository.listCoupons(filters)
      res.json({ success: true, data: coupons })
    } catch (err) {
      res.status(500).json({ success: false, message: String(err) })
    }
  })

  router.post('/', async (req, res) => {
    try {
      const coupon = await config.repository.createCoupon(req.body)
      res.status(201).json({ success: true, data: coupon })
    } catch (err) {
      res.status(500).json({ success: false, message: String(err) })
    }
  })

  router.get('/:id', async (req, res) => {
    try {
      const coupons = await config.repository.listCoupons()
      const coupon = coupons.find(c => c.id === req.params.id)
      if (!coupon) return res.status(404).json({ success: false, message: 'Not found' })
      const redemptionCount = await config.repository.getRedemptionCount(req.params.id)
      res.json({ success: true, data: { ...coupon, redemptionCount } })
    } catch (err) {
      res.status(500).json({ success: false, message: String(err) })
    }
  })

  router.put('/:id', async (req, res) => {
    try {
      const coupon = await config.repository.updateCoupon(req.params.id, req.body)
      res.json({ success: true, data: coupon })
    } catch (err) {
      res.status(500).json({ success: false, message: String(err) })
    }
  })

  router.delete('/:id', async (req, res) => {
    try {
      await config.repository.deleteCoupon(req.params.id)
      res.json({ success: true })
    } catch (err) {
      res.status(500).json({ success: false, message: String(err) })
    }
  })

  return router
}
