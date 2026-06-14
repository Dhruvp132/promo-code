# @promo/adapters

`CouponRepository` implementations for `@promo/core` against real databases.

## Install

```bash
bun add @promo/adapters @promo/core
```

## Payload CMS

```ts
import { PayloadCouponRepository } from '@promo/adapters/payload'
import { validateCoupon } from '@promo/core'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const repo = new PayloadCouponRepository(payload)

const result = await validateCoupon(repo, {
  code: 'SAVE20',
  userId: 'user-1',
  purchaseType: 'coin',
  baseAmount: 5000,
})
```

Requires `payload >= 2.0.0` as a peer dependency, plus the
`coupon-codes` and `coupon-code-redemptions` collections (see the
[root README](https://github.com/REPLACE_ME/promo#readme) for the
expected schema).
