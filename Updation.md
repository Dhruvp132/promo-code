# Production Hardening & Release Plan for `@promo`

## Objective

Upgrade the `@promo` monorepo from:

> “well-architected coupon library”

to:

> “production-grade promotion engine SDK suitable for high-concurrency real-world usage.”

Primary goals:

1. Eliminate race conditions
2. Improve transaction safety
3. Improve npm ecosystem compatibility
4. Reduce onboarding friction
5. Improve adoption potential
6. Prepare package for public npm release

---

# PHASE 1 — CONCURRENCY & TRANSACTION SAFETY

---

# Problem 1 — Non-atomic redemption flow

## Current Architecture

Current flow:

```ts
await repo.createRedemption(...)
await repo.incrementUsageCount(...)
```

This is unsafe.

Possible failures:

* redemption succeeds, increment fails
* increment succeeds, redemption fails
* retry duplicates redemption
* webhook replay causes double increment

This creates inconsistent coupon state.

---

# Required Change

Replace:

```ts
createRedemption()
incrementUsageCount()
```

with:

```ts
recordSuccessfulRedemption()
```

Single atomic repository operation.

---

# Required Interface Refactor

## OLD

```ts
interface CouponRepository {
  createRedemption(data: RedemptionInput): Promise<void>
  incrementUsageCount(couponId: string): Promise<void>
}
```

---

## NEW

```ts
interface CouponRepository {
  recordSuccessfulRedemption(
    data: RedemptionInput
  ): Promise<void>
}
```

---

# Implementation Requirements

Each adapter/database implementation MUST:

* wrap operation in transaction
* create redemption row
* increment usage count
* ensure rollback on failure

---

# Acceptance Criteria

* no partial redemption states
* transaction rollback works
* duplicate increments impossible
* all tests pass

---

# Migration Notes

Update:

* README examples
* studio usage
* Payload adapter
* all tests
* integration examples

---

---

# Problem 2 — Coupon oversubscription race condition

## Current Problem

Flow currently:

```ts
validateCoupon()
→ check usage limit
→ payment
→ increment usage
```

Two users can validate simultaneously when only one redemption remains.

This causes oversubscription.

---

# Required Solution

Introduce atomic reservation support.

---

# New Concept

Add optional reservation system:

```ts
reserveCouponUsage()
confirmCouponUsage()
releaseCouponReservation()
```

---

# New Repository Interface

```ts
interface CouponRepository {
  reserveCouponUsage(
    couponId: string,
    userId: string
  ): Promise<ReservationResult>

  confirmCouponUsage(
    reservationId: string,
    paymentId: string
  ): Promise<void>

  releaseCouponReservation(
    reservationId: string
  ): Promise<void>
}
```

---

# Reservation Rules

Reservations MUST:

* expire automatically
* prevent oversubscription
* support payment failures
* support webhook retries

---

# Suggested DB Schema

```ts
coupon_reservations
```

Fields:

```ts
id
coupon_id
user_id
expires_at
status
payment_id
created_at
```

---

# Acceptance Criteria

* no oversubscription possible
* concurrent validation safe
* reservation expiration works
* webhook replay safe

---

# Important

This system should be OPTIONAL.

Small/simple users can still use direct validation.

Enterprise users can enable reservation mode.

---

# PHASE 2 — IDPOTENCY & WEBHOOK SAFETY

---

# Problem 3 — Webhook replay duplication

Stripe and payment providers retry webhooks.

Current architecture allows duplicate redemption creation.

---

# Required Change

Add idempotency support.

---

# Required API

```ts
recordSuccessfulRedemption({
  ...
  idempotencyKey: string
})
```

---

# Rules

Repository MUST:

* reject duplicates
* safely return existing result
* avoid duplicate increments

---

# Suggested DB Constraint

Unique index:

```sql
UNIQUE(idempotency_key)
```

---

# Acceptance Criteria

* duplicate webhooks safe
* repeated requests do not duplicate redemption
* usage counts remain correct

---

# PHASE 3 — PACKAGE ARCHITECTURE IMPROVEMENTS

---

# Problem 4 — Missing exports configuration

Current package lacks robust exports setup.

This causes:

* ESM/CJS issues
* bundler incompatibility
* broken IDE resolution

---

# Required Change

Add proper exports map.

---

# Required `package.json`

```json
{
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  }
}
```

Apply to all packages.

---

# Problem 5 — Missing tree-shaking support

Add:

```json
{
  "sideEffects": false
}
```

where valid.

---

# Problem 6 — Missing package metadata

Add:

```json
{
  "homepage": "",
  "repository": "",
  "bugs": "",
  "keywords": [
    "coupon",
    "promo-code",
    "promotion-engine",
    "discount",
    "typescript",
    "bun"
  ]
}
```

---

# PHASE 4 — DEVELOPER EXPERIENCE IMPROVEMENTS

---

# Problem 7 — High onboarding friction

Current setup requires implementing 10 repository methods immediately.

This reduces adoption.

---

# Required Solution

Add `@promo/memory` adapter.

---

# New Package

```txt
packages/memory
```

---

# Features

Provide:

```ts
InMemoryCouponRepository
```

with:

* full repository implementation
* zero dependencies
* test/dev usage
* example seed data

---

# Required Example

```ts
import { InMemoryCouponRepository } from '@promo/memory'

const repo = new InMemoryCouponRepository({
  coupons: [...]
})
```

---

# Acceptance Criteria

User can test library in under 5 minutes.

---

# PHASE 5 — STUDIO IMPROVEMENTS

---

# Problem 8 — Studio is under-positioned

Current README treats studio as secondary.

Studio is actually major differentiator.

---

# Required Changes

Move Studio section higher in README.

Add:

* screenshots
* GIFs
* quickstart
* architecture diagram

---

# Required Marketing Position

Replace wording like:

> “promo code library”

with:

> “framework-agnostic promotion engine SDK”

---

# PHASE 6 — FEATURE ROADMAP FOUNDATIONS

---

# Required New Fields

Add optional metadata support.

---

# Coupon Type Update

```ts
interface Coupon {
  metadata?: Record<string, unknown>
}
```

---

# Redemption Type Update

```ts
interface RedemptionInput {
  metadata?: Record<string, unknown>
}
```

---

# Purpose

Supports:

* analytics
* campaign tracking
* affiliate attribution
* experiments
* fraud systems

---

# PHASE 7 — VALIDATION SYSTEM IMPROVEMENTS

---

# Problem 9 — Validation pipeline is rigid

Current validation rules are fixed.

Advanced users need extensibility.

---

# Required Change

Add custom validation hooks.

---

# Example API

```ts
validateCoupon(repo, params, {
  customValidators: [
    async (ctx) => {
      if (...) {
        return {
          valid: false,
          errorCode: 'CUSTOM_RULE'
        }
      }

      return { valid: true }
    }
  ]
})
```

---

# Requirements

Custom validators MUST:

* run after core validation
* support async
* support fail-fast
* support custom error codes

---

# PHASE 8 — TESTING IMPROVEMENTS

---

# Required Test Additions

Add concurrency tests.

---

# Required Scenarios

## Concurrent redemption tests

Simulate:

* 100 simultaneous validations
* limited coupon quantity
* reservation conflicts

---

## Webhook replay tests

Simulate:

* duplicate webhook delivery
* duplicate idempotency key

---

## Transaction rollback tests

Force:

* DB failure during redemption
* increment failure
* rollback verification

---

# Required Coverage Goal

Target:

```txt
90%+ coverage
```

for core package.

---

# PHASE 9 — DOCUMENTATION IMPROVEMENTS

---

# Required README Improvements

Add:

---

## Architecture Diagram

Show:

```txt
App
 ↓
@promo/core
 ↓
CouponRepository
 ↓
Database Adapter
```

---

## Real Integration Examples

Required examples:

* Next.js
* Express
* Payload CMS
* Bun server

---

## Production Best Practices

Add section covering:

* webhook safety
* transactions
* reservations
* retries
* idempotency

---

# PHASE 10 — RELEASE ENGINEERING

---

# Required Tooling

Add:

* Changesets
* GitHub Actions
* npm provenance
* automated release workflow

---

# Required GitHub Actions

## CI workflow

Run:

```bash
bun install
bun test
bun run build
```

---

## Publish workflow

On version tag:

```bash
npm publish --provenance
```

---

# Required Badges

Add:

* npm version
* bundle size
* CI status
* coverage
* license

---

# PHASE 11 — OPTIONAL FUTURE FEATURES

Do NOT implement yet.

Track separately.

---

# Future Features

* stacked coupons
* exclusion groups
* campaign engine
* analytics engine
* fraud detection hooks
* geo restrictions
* user segment targeting
* AB testing support
* GraphQL API
* dashboard auth
* SaaS hosted version

---

# PRIORITY ORDER

Implement in this order:

1. atomic redemption
2. idempotency
3. reservation system
4. exports/package fixes
5. memory adapter
6. tests
7. README improvements
8. studio positioning
9. validation hooks
10. advanced features

---

# IMPORTANT IMPLEMENTATION RULES

## Rules Claude MUST follow

### DO NOT:

* introduce breaking API changes unnecessarily
* tightly couple DB logic into core package
* add framework-specific logic to `@promo/core`
* introduce runtime dependencies into core

---

### MUST:

* keep core zero-dependency
* preserve framework agnosticism
* maintain strict TypeScript typing
* preserve Bun compatibility
* support Node.js ESM environments

---

# FINAL GOAL

Result should become:

> Production-grade framework-agnostic promotion engine SDK for TypeScript/Bun ecosystems with transactional safety, extensible validation, admin tooling, and adapter-driven architecture.
