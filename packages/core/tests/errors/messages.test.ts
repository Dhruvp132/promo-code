import { describe, it, expect } from 'bun:test'
import { CouponErrorCode } from '../../src/errors/codes'
import { COUPON_ERROR_MESSAGES } from '../../src/errors/messages'

describe('COUPON_ERROR_MESSAGES', () => {
  it('has a message for every error code', () => {
    const codes = Object.values(CouponErrorCode)
    for (const code of codes) {
      expect(COUPON_ERROR_MESSAGES[code]).toBeDefined()
      expect(typeof COUPON_ERROR_MESSAGES[code]).toBe('string')
    }
  })
})
