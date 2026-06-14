#!/usr/bin/env node
// packages/studio/src/cli.ts
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { createServer } from './server/index.js'

const args = process.argv.slice(2)

if (args[0] === 'init') {
  const configContent = `import { defineConfig } from '@promo/studio'
// import { MyRepo } from './src/db/couponRepository'

export default defineConfig({
  repository: null as any, // replace with your CouponRepository implementation
  port: 4242,
  categories: ['coin', 'xp'] as const,
  currency: 'USD',
})
`
  await writeFile(path.join(process.cwd(), 'promo-studio.config.ts'), configContent, 'utf8')
  console.log('Created promo-studio.config.ts — fill in your repository implementation.')
  process.exit(0)
}

const configPath = path.join(process.cwd(), 'promo-studio.config.ts')
let config: Awaited<ReturnType<typeof import('./config.js').defineConfig>>

try {
  const mod = await import(pathToFileURL(configPath).href)
  config = mod.default
} catch {
  console.error('Could not load promo-studio.config.ts. Run: npx promo-studio init')
  process.exit(1)
}

const port = config.port ?? 4242
createServer(config).listen(port, () => {
  console.log(`Promo Studio running at http://localhost:${port}`)
})
