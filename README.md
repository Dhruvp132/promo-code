# @promo — Framework-Agnostic Promotion Engine SDK

<!-- TODO: replace REPLACE_ME with the actual GitHub org/repo before publishing -->

A framework-agnostic TypeScript monorepo for adding coupon, discount, and promotion logic to any application. You own the database layer — the library calls your implementation through a typed `CouponRepository` interface, with transactional, idempotent, and webhook-safe redemption built in.

[![npm version](https://img.shields.io/npm/v/@promo/core.svg)](https://www.npmjs.com/package/@promo/core)
[![CI](https://github.com/REPLACE_ME/promo/actions/workflows/ci.yml/badge.svg)](https://github.com/REPLACE_ME/promo/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4+-blue.svg)](https://www.typescriptlang.org/)

---

## Architecture

```
┌─────────────┐
│     App     │   your code (Next.js, Express, Bun server, Payload, ...)
└──────┬──────┘
       ↓
┌─────────────┐
│ @promo/core │   validateCoupon(), recordSuccessfulRedemption contract,
└──────┬──────┘   calculateDiscount(), calculateBonus(), validation hooks
       ↓
┌──────────────────────┐
│   CouponRepository    │   the only contract — you implement this
└──────┬────────────────┘
       ↓
┌────────────────────────────────────────┐
│            Database Adapter              │
│  @promo/adapters (Payload CMS),          │
│  @promo/memory (in-memory, for testing), │
│  or your own (Drizzle, Prisma, raw SQL)  │
└────────────────────────────────────────┘
```

---

## Packages

| Package | Version | Description |
|---------|---------|-------------|
| [`@promo/core`](./packages/core) | `0.1.0` | Pure validation + calculation logic. Zero dependencies. |
| [`@promo/adapters`](./packages/adapters) | `0.1.0` | Pre-built `CouponRepository` implementations (Payload CMS). |
| [`@promo/memory`](./packages/memory) | `0.1.0` | Zero-dependency in-memory `CouponRepository` — test/dev in minutes. |
| [`@promo/studio`](./packages/studio) | `0.1.0` | Framework-agnostic admin dashboard — `npx promo-studio` |

---

## Studio quickstart

`@promo/studio` is a full admin dashboard (coupon CRUD, redemption log, analytics) that runs against your own `CouponRepository` — no separate backend to build.

```bash
npx promo-studio init     # generates promo-studio.config.ts
npx promo-studio          # starts the dashboard at http://localhost:4242
```

See [`@promo/studio`](#promostudio) below for full configuration.

---

## Quick Start

### 1. Install

```bash
npm install @promo/core
# or
bun add @promo/core
```

### 2. Implement the repository interface

```typescript
import type { CouponRepository } from '@promo/core'

// Define your own category strings
type MyCategory = 'coin' | 'xp' | 'subscription'

class MyCouponRepository implements CouponRepository<MyCategory> {
  async findByCode(code: string) { /* query your DB */ }
  async getRedemptionCount(couponId: string) { /* ... */ }
  async getUserRedemptionCount(couponId: string, userId: string) { /* ... */ }
  async getUserTotalDeposit(userId: string) { /* ... */ }
  async recordSuccessfulRedemption(data) { /* atomic: create redemption + bump usage count */ }
  async listCoupons(filters?) { /* ... */ }
  async createCoupon(data) { /* ... */ }
  async updateCoupon(id, data) { /* ... */ }
  async deleteCoupon(id) { /* ... */ }
}
```

Don't want to implement this yet? Start with [`@promo/memory`](#promomemory) — a zero-dependency in-memory implementation you can use in under 5 minutes.

### 3. Validate a coupon

```typescript
import { validateCoupon } from '@promo/core'

const repo = new MyCouponRepository()

const result = await validateCoupon(repo, {
  code: 'SAVE20',
  userId: 'user_123',
  purchaseType: 'coin',
  baseAmount: 5000,        // in cents
  packageId: 'pkg_3',     // optional — only if coupon can be package-restricted
})

if (result.valid) {
  console.log(result.discountAmount)  // e.g. 1000 (cents)
  console.log(result.bonusValue)      // null for discount coupons
} else {
  console.log(result.errorCode)       // e.g. 'COUPON_EXPIRED'
  console.log(result.message)         // human-readable
}
```

### 4. Record the redemption after payment succeeds

```typescript
// Only call this after successful payment — never before.
// recordSuccessfulRedemption is a single atomic operation: it creates the
// redemption record AND increments the coupon's usage count together.
await repo.recordSuccessfulRedemption({
  couponId: result.coupon.id,
  userId: 'user_123',
  paymentId: 'pay_abc',
  rewardType: result.coupon.rewardType,
  discountApplied: result.discountAmount,
  redeemedAt: new Date().toISOString(),
  // Derive from your payment provider's event ID (e.g. Stripe webhook event id)
  // so retried/replayed webhooks don't double-redeem.
  idempotencyKey: 'evt_abc123',
})
```

---

## Package Reference

### `@promo/core`

#### `validateCoupon(repo, params, options?)`

Runs 10 validation rules in order. Fail-fast — stops at the first failed rule. An optional `options.customValidators` array runs afterwards (see [Validation Hooks](#validation-hooks)).

```typescript
import { validateCoupon } from '@promo/core'

const result = await validateCoupon(repo, {
  code: string,          // case-insensitive, trimmed automatically
  userId: string,
  purchaseType: TCategory,
  baseAmount: number,    // integer cents
  packageId?: string,    // omit if not checking package restriction
}, {
  customValidators: [],  // optional, see Validation Hooks
})
```

**Validation pipeline (in order):**

| Step | Rule | Error code |
|------|------|------------|
| 1 | Coupon exists in DB | `COUPON_NOT_FOUND` |
| 2 | `isActive === true` | `COUPON_INACTIVE` |
| 3 | `now >= startDate` | `COUPON_NOT_YET_VALID` |
| 4 | `now <= endDate` | `COUPON_EXPIRED` |
| 5 | `purchaseType` in `appliesTo[]` | `COUPON_WRONG_CATEGORY` |
| 6 | `packageId` matches if coupon is restricted | `COUPON_WRONG_PACKAGE` |
| 7 | `baseAmount >= minimumPurchaseAmount` | `MINIMUM_PURCHASE_NOT_MET` |
| 8 | `globalUsageCount < globalUsageLimit` (0 = unlimited) | `GLOBAL_LIMIT_REACHED` |
| 9 | user redemptions < `perUserLimit` (0 = unlimited) | `USER_LIMIT_REACHED` |
| 10 | `firstTimePurchaseOnly` → `getUserTotalDeposit === 0` | `FIRST_TIME_ONLY` |

**Return type:**

```typescript
// Success
{
  valid: true
  coupon: Coupon<TCategory>
  discountAmount: number       // cents, always 0 for bonus coupons
  bonusValue: number | null    // null for discount coupons
  bonusType: 'percentage' | 'fixed' | null
}

// Failure
{
  valid: false
  errorCode: CouponErrorCode | string  // string for custom validator error codes
  message: string                      // human-readable, from COUPON_ERROR_MESSAGES
}
```

---

#### `calculateDiscount(coupon, baseAmount)`

Pure synchronous. Safe to call independently (e.g. to preview discount in UI).

```typescript
import { calculateDiscount } from '@promo/core'

const discount = calculateDiscount(coupon, 5000)
// Percentage: Math.round(5000 * 0.20) = 1000, capped by maxDiscountCap if set
// Fixed:      Math.min(fixedValue, baseAmount)
// Non-discount coupon: always 0
```

| `discountType` | Formula | Cap |
|----------------|---------|-----|
| `'percentage'` | `Math.round(baseAmount × value / 100)` | `maxDiscountCap` if set |
| `'fixed'` | `Math.min(discountValue, baseAmount)` | Cannot exceed purchase amount |

Result is always `>= 0`.

---

#### `calculateBonus(coupon, baseQuantity)`

Pure synchronous. `baseQuantity` is the item quantity (coins, XP units, etc.) — not cents.

```typescript
import { calculateBonus } from '@promo/core'

const bonus = calculateBonus(coupon, 1000)
// Percentage: Math.round(1000 * 0.10) = 100
// Fixed:      Math.floor(bonusValue)
// Non-bonus coupon: always 0
```

| `bonusType` | Formula |
|-------------|---------|
| `'percentage'` | `Math.round(baseQuantity × bonusValue / 100)` |
| `'fixed'` | `Math.floor(bonusValue)` |

---

#### `CouponRepository<TCategory>` interface

The only contract between this library and your database. Every method is async.

```typescript
interface CouponRepository<TCategory extends string = string> {
  // --- Validation reads (called by validateCoupon) ---
  findByCode(code: string): Promise<Coupon<TCategory> | null>
  getRedemptionCount(couponId: string): Promise<number>
  getUserRedemptionCount(couponId: string, userId: string): Promise<number>
  getUserTotalDeposit(userId: string): Promise<number>

  // --- Atomic write (called after successful payment) ---
  // Creates the redemption record AND increments globalUsageCount in one
  // operation. Supports an optional idempotencyKey for webhook replay safety.
  recordSuccessfulRedemption(data: RedemptionInput): Promise<void>

  // --- CRUD (used by studio + your admin) ---
  listCoupons(filters?: CouponFilters<TCategory>): Promise<Coupon<TCategory>[]>
  createCoupon(data: CreateCouponInput<TCategory>): Promise<Coupon<TCategory>>
  updateCoupon(id: string, data: Partial<CreateCouponInput<TCategory>>): Promise<Coupon<TCategory>>
  deleteCoupon(id: string): Promise<void>

  // --- Optional reservation API (enterprise / high-concurrency mode) ---
  // Not implemented by @promo/adapters or @promo/memory. See
  // "Production Best Practices" for when you'd implement these.
  reserveCouponUsage?(couponId: string, userId: string): Promise<ReservationResult>
  confirmCouponUsage?(reservationId: string, paymentId: string): Promise<void>
  releaseCouponReservation?(reservationId: string): Promise<void>
}
```

---

#### `Coupon<TCategory>` type

```typescript
interface Coupon<TCategory extends string = string> {
  id: string
  code: string
  isActive: boolean
  startDate: string              // ISO 8601
  endDate: string                // ISO 8601
  rewardType: 'discount' | 'bonus'

  // Discount fields (present when rewardType === 'discount')
  discountType?: 'percentage' | 'fixed'
  discountValue?: number         // percentage: 0–100  |  fixed: cents

  // Bonus fields (present when rewardType === 'bonus')
  bonusType?: 'percentage' | 'fixed'
  bonusValue?: number

  appliesTo: TCategory[]         // which purchase categories this coupon applies to
  applicablePackageId?: string   // restrict to a specific package (omit = all packages)

  globalUsageLimit: number       // 0 = unlimited
  globalUsageCount: number       // current redemption count
  perUserLimit: number           // 0 = unlimited per user
  firstTimePurchaseOnly: boolean

  maxDiscountCap?: number        // cents — caps percentage discounts (e.g. max $20 off)
  minimumPurchaseAmount?: number // cents — minimum order value to use coupon

  metadata?: Record<string, unknown> // free-form: analytics, campaign tracking, etc.
}
```

---

#### `CouponErrorCode` enum

```typescript
import { CouponErrorCode } from '@promo/core'

CouponErrorCode.COUPON_NOT_FOUND
CouponErrorCode.COUPON_INACTIVE
CouponErrorCode.COUPON_NOT_YET_VALID
CouponErrorCode.COUPON_EXPIRED
CouponErrorCode.COUPON_WRONG_CATEGORY
CouponErrorCode.COUPON_WRONG_PACKAGE
CouponErrorCode.MINIMUM_PURCHASE_NOT_MET
CouponErrorCode.GLOBAL_LIMIT_REACHED
CouponErrorCode.USER_LIMIT_REACHED
CouponErrorCode.FIRST_TIME_ONLY
```

All error codes are string literals (e.g. `"COUPON_EXPIRED"`) — safe to compare, serialize, and send over HTTP.

---

#### `RedemptionInput` type

```typescript
interface RedemptionInput {
  couponId: string
  userId: string
  paymentId: string
  rewardType: 'discount' | 'bonus'
  discountApplied?: number       // cents — provide when rewardType === 'discount'
  bonusApplied?: number          // units — provide when rewardType === 'bonus'
  redeemedAt: string             // ISO 8601
  idempotencyKey?: string        // dedupe webhook retries — see Idempotency section
  metadata?: Record<string, unknown>
}
```

---

## Idempotency

Payment providers retry webhooks. Without protection, a retried webhook would
call `recordSuccessfulRedemption` twice — double-counting usage and creating a
duplicate redemption row.

Pass `idempotencyKey` (derive it from your payment provider's event ID, e.g. a
Stripe webhook event ID) and adapters will treat a repeat call with the same
key as a safe no-op:

```typescript
await repo.recordSuccessfulRedemption({
  couponId: result.coupon.id,
  userId: currentUser.id,
  paymentId: payment.id,
  rewardType: result.coupon.rewardType,
  discountApplied: result.discountAmount,
  redeemedAt: new Date().toISOString(),
  idempotencyKey: stripeEvent.id, // e.g. 'evt_1NXyz...'
})
```

If you implement your own `CouponRepository`, give the redemptions table/collection
a unique index on `idempotencyKey` and check for an existing row before inserting.

---

## Validation Hooks

Advanced rules beyond the built-in 10 (fraud checks, geo restrictions,
experiment flags, etc.) can be added via `customValidators`. They run after
the core rules pass, in order, and fail fast:

```typescript
import { validateCoupon } from '@promo/core'

const result = await validateCoupon(repo, params, {
  customValidators: [
    async (ctx) => {
      if (await isBlockedRegion(ctx.params.userId)) {
        return { valid: false, errorCode: 'REGION_BLOCKED' }
      }
      return { valid: true }
    },
  ],
})
```

Each validator receives `{ coupon, params, discountAmount, bonusValue, bonusType }`
and returns `{ valid: true }` or `{ valid: false, errorCode: string }`. Custom
error codes are returned as-is on `result.errorCode`; if no message exists for
the code, `result.message` falls back to `'Validation failed'`.

---

### `@promo/adapters`

Pre-built `CouponRepository` implementations. Peer-dep on `@promo/core`.

#### Payload CMS adapter

```bash
npm install @promo/adapters payload
```

```typescript
import { PayloadCouponRepository } from '@promo/adapters/payload'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

const payload = await getPayload({ config: configPromise })
const repo = new PayloadCouponRepository(payload)

// Use with validateCoupon, studio, or your own code
const result = await validateCoupon(repo, { ... })
```

**Required Payload collections:**

| Collection slug | Purpose |
|----------------|---------|
| `coupon-codes` | Coupon records |
| `coupon-code-redemptions` | Redemption tracking |
| `wallets` | `totalDeposit` field — used for first-time-only check |

**`appliesTo` field mapping:**

Payload stores `appliesTo` as a single string (`'xp'`, `'coin'`, `'both'`). The adapter normalizes it to an array on read and back to a string on write:

| Payload value | `Coupon.appliesTo` |
|---------------|-------------------|
| `'xp'` | `['xp']` |
| `'coin'` | `['coin']` |
| `'both'` | `['xp', 'coin']` |

---

### `@promo/memory`

Zero-dependency in-memory `CouponRepository`. Use it for local development,
tests, and onboarding — no database required.

```bash
npm install @promo/memory
```

```typescript
import { InMemoryCouponRepository } from '@promo/memory'
import { validateCoupon } from '@promo/core'

const repo = new InMemoryCouponRepository({
  coupons: [
    {
      id: '1', code: 'SAVE20', isActive: true,
      startDate: '2024-01-01T00:00:00Z', endDate: '2099-01-01T00:00:00Z',
      rewardType: 'discount', discountType: 'percentage', discountValue: 20,
      appliesTo: ['coin'],
      globalUsageLimit: 0, globalUsageCount: 0,
      perUserLimit: 0, firstTimePurchaseOnly: false,
    },
  ],
})

const result = await validateCoupon(repo, {
  code: 'SAVE20', userId: 'user-1', purchaseType: 'coin', baseAmount: 5000,
})
```

Implements `recordSuccessfulRedemption` with idempotency-key tracking. Does
not implement the optional reservation methods. Not for production use —
state is in-process only and lost on restart.

---

### `@promo/studio`

Admin UI for managing coupons via CLI. No build step required for consumers.

#### Installation

```bash
npm install -g @promo/studio
# or run without installing:
npx @promo/studio
bunx @promo/studio
```

#### Setup

```bash
# Generate config file in current directory
npx promo-studio init
```

This creates `promo-studio.config.ts`:

```typescript
import { defineConfig } from '@promo/studio'
import { myRepo } from './src/db/couponRepository'

export default defineConfig({
  repository: myRepo,
  port: 4242,                                          // default: 4242
  categories: ['coin', 'xp', 'subscription'] as const,
  currency: 'USD',                                     // display only
})
```

#### Start the studio

```bash
npx promo-studio
# Studio running at http://localhost:4242
```

#### Studio pages

| Route | Features |
|-------|---------|
| `/coupons` | List all coupons, filter by status/category, toggle active |
| `/coupons/new` | Create coupon — full field set, category multi-select from config |
| `/coupons/:id` | Edit, view usage stats, deactivate, delete |
| `/redemptions` | Full redemption log, filter by coupon / user / date range |
| `/analytics` | Usage per coupon, top coupons, redemption trend chart |

---

## Generic Categories (`TCategory`)

The `appliesTo` field is fully generic. You define your own category strings and TypeScript enforces them everywhere:

```typescript
type GameCategory = 'coins' | 'gems' | 'vip_pass'

// TypeScript will error if you pass 'xp' — it's not a GameCategory
const result = await validateCoupon<GameCategory>(repo, {
  purchaseType: 'coins',   // ✅
  purchaseType: 'xp',      // ❌ Type error
  ...
})
```

Define your categories once and they flow through the entire library — `Coupon<T>`, `CouponRepository<T>`, `CreateCouponInput<T>`, `StudioConfig<T>`.

---

## Implementing a Custom Repository

You are not required to use `@promo/adapters`. Implement `CouponRepository<TCategory>` against any data source:

```typescript
import type { CouponRepository, Coupon, RedemptionInput } from '@promo/core'
import { db } from './db'   // Drizzle, Prisma, raw SQL, whatever

type Category = 'coin' | 'xp'

export class DrizzleCouponRepository implements CouponRepository<Category> {
  async findByCode(code: string): Promise<Coupon<Category> | null> {
    const row = await db.query.coupons.findFirst({
      where: eq(coupons.code, code.toUpperCase()),
    })
    if (!row) return null
    return {
      id: String(row.id),
      code: row.code,
      isActive: row.is_active,
      startDate: row.start_date.toISOString(),
      endDate: row.end_date.toISOString(),
      rewardType: row.reward_type,
      discountType: row.discount_type ?? undefined,
      discountValue: row.discount_value ?? undefined,
      bonusType: row.bonus_type ?? undefined,
      bonusValue: row.bonus_value ?? undefined,
      appliesTo: row.applies_to,                 // already an array in your schema
      applicablePackageId: row.package_id ?? undefined,
      globalUsageLimit: row.global_usage_limit,
      globalUsageCount: row.global_usage_count,
      perUserLimit: row.per_user_limit,
      firstTimePurchaseOnly: row.first_time_only,
      maxDiscountCap: row.max_discount_cap ?? undefined,
      minimumPurchaseAmount: row.minimum_purchase_amount ?? undefined,
    }
  }

  // ... implement remaining methods (getRedemptionCount, getUserRedemptionCount,
  // getUserTotalDeposit, recordSuccessfulRedemption, listCoupons, createCoupon,
  // updateCoupon, deleteCoupon)
}
```

---

## End-to-End Integration Example

```typescript
// 1. User applies coupon at checkout
const result = await validateCoupon(repo, {
  code: req.body.couponCode,
  userId: currentUser.id,
  purchaseType: 'coin',
  baseAmount: packagePriceInCents,
  packageId: req.body.packageId,
})

if (!result.valid) {
  return res.status(400).json({ error: result.message })
}

const finalAmount = packagePriceInCents - result.discountAmount

// 2. Charge the customer
const payment = await stripe.paymentIntents.create({
  amount: finalAmount,
  currency: 'usd',
})

// 3. On payment success (webhook) — NEVER before.
// recordSuccessfulRedemption atomically creates the redemption record and
// bumps globalUsageCount, and is safe to call again with the same
// idempotencyKey if the webhook is retried.
await repo.recordSuccessfulRedemption({
  couponId: result.coupon.id,
  userId: currentUser.id,
  paymentId: payment.id,
  rewardType: result.coupon.rewardType,
  discountApplied: result.discountAmount,
  redeemedAt: new Date().toISOString(),
  idempotencyKey: stripeEvent.id,
})

// 4. Credit bonus if applicable
if (result.bonusValue) {
  const bonusUnits = calculateBonus(result.coupon, baseQuantity)
  await creditBonus(currentUser.id, bonusUnits, result.coupon.bonusType)
}
```

---

## Development

### Prerequisites

- [Bun](https://bun.sh) `>= 1.0`

### Setup

```bash
git clone <repo>
cd PromotionalCodePackage
bun install
```

### Build all packages

```bash
bun run build
```

### Run tests

```bash
bun test
```

All tests are in `packages/core/src/__tests__/`. Each of the 10 error codes has a dedicated test. 40 tests total.

### Test a single package

```bash
cd packages/core && bun test
```

### Project structure

```
PromotionalCodePackage/
├── packages/
│   ├── core/
│   │   ├── src/
│   │   │   ├── domain/          # Coupon, CouponRepository, ValidationResult types
│   │   │   ├── validation/      # validateCoupon(), rules (one fn per rule)
│   │   │   ├── calculation/     # calculateDiscount(), calculateBonus()
│   │   │   ├── errors/          # CouponErrorCode enum, error messages
│   │   │   └── index.ts         # public API exports
│   │   └── package.json
│   ├── adapters/
│   │   ├── src/
│   │   │   └── payload/         # PayloadCouponRepository + mappers
│   │   └── package.json
│   ├── memory/
│   │   ├── src/                 # InMemoryCouponRepository
│   │   └── package.json
│   └── studio/
│       ├── src/
│       │   ├── cli.ts           # CLI entrypoint (init + start)
│       │   ├── config.ts        # StudioConfig + defineConfig
│       │   ├── server/          # Express API server
│       │   └── ui/              # React + Vite admin frontend
│       └── package.json
├── package.json                 # Bun workspace root
└── tsconfig.json
```

---

## Production Best Practices

**Webhook safety.** Only call `recordSuccessfulRedemption` from a payment
webhook handler (e.g. Stripe `payment_intent.succeeded`), never at checkout
time before payment is confirmed.

**Idempotency.** Always pass `idempotencyKey` derived from the webhook
event ID. Adapters treat repeats as a no-op — see [Idempotency](#idempotency).

**Transactions.** `recordSuccessfulRedemption` is expected to be atomic:
either both the redemption record and the usage-count increment happen, or
neither does. The Payload adapter does this best-effort within Payload's
Local API; if you write your own adapter against Postgres/MySQL/Mongo, wrap
both writes in a real DB transaction.

**Retries.** Webhook delivery can retry on timeouts. Combined with
idempotency keys, retries are safe — design your adapter so repeated calls
with the same key are cheap (e.g. an indexed lookup before insert).

**Reservations (future / enterprise).** For globally-limited coupons under
high concurrency, two validations can both pass moments before only one
redemption slot remains. The optional `reserveCouponUsage` /
`confirmCouponUsage` / `releaseCouponReservation` methods on
`CouponRepository` exist as a forward-compatible contract for adapters that
need to hold a temporary reservation during the payment step. Not
implemented in this release — most apps don't need it.

---

## Design Decisions

**Why no built-in DB layer?**
Consumers bring their own DB. The `CouponRepository` interface is the contract — the library never touches a database directly. This makes `@promo/core` zero-dependency and usable anywhere: Node.js, Bun, edge runtimes, serverless.

**Why generic `TCategory`?**
Every app has different purchase categories. Making `appliesTo: TCategory[]` generic means TypeScript enforces your category strings at compile time rather than accepting any string.

**Why fail-fast validation?**
Rules run in a fixed order. The first failure returns immediately — the user sees the most relevant error, not a list of all failures. Sync checks (active, dates, category, package, minimum amount, global limit) run before async checks (per-user count, first-time deposit) to minimize DB queries.

**Why a single `recordSuccessfulRedemption`?**
Coupon usage must never be recorded until money changes hands, and it must
never be recorded partially. A single atomic call — rather than separate
"create redemption" and "increment usage" steps — eliminates the
inconsistent states that come from one succeeding and the other failing.

---

## Versioning

Follows [Semantic Versioning](https://semver.org/). Packages are versioned independently via [Changesets](https://github.com/changesets/changesets).

- `@promo/core` — stable public API, breaking changes are major bumps
- `@promo/adapters` — can release new adapters without touching core
- `@promo/memory` — versioned alongside core, tracks the same `CouponRepository` contract
- `@promo/studio` — independent UI/CLI releases

---

## License

MIT
