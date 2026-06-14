// packages/studio/src/config.ts
import type { CouponRepository } from '@promo/core'

export interface StudioConfig<TCategory extends string = string> {
  repository: CouponRepository<TCategory>
  port?: number
  categories: TCategory[]
  currency?: string
}

export function defineConfig<TCategory extends string>(
  config: StudioConfig<TCategory>,
): StudioConfig<TCategory> {
  return config
}
