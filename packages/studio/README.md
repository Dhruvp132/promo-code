# @promo/studio

Framework-agnostic admin dashboard for managing coupons backed by any
`@promo/core` `CouponRepository`.

## Install

```bash
bun add @promo/studio @promo/core
```

## Usage

```ts
// promo-studio.config.ts
import { defineConfig } from '@promo/studio'
import { repository } from './my-repo'

export default defineConfig({
  repository,
  categories: ['coin', 'xp'] as const,
  port: 4242,
})
```

```bash
bunx promo-studio init   # scaffold promo-studio.config.ts
bunx promo-studio        # start the dashboard
```

Then open `http://localhost:4242` to view and manage coupons.

See the [root README](https://github.com/REPLACE_ME/promo#readme) for the
full Studio quickstart and configuration reference.
