import express, { type Express } from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { StudioConfig } from '../config.js'
import { couponsRouter } from './routes/coupons.js'
import { redemptionsRouter } from './routes/redemptions.js'
import { analyticsRouter } from './routes/analytics.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export function createServer(config: StudioConfig): Express {
  const app = express()
  app.use(express.json())

  // API routes
  app.use('/api/coupons', couponsRouter(config))
  app.use('/api/redemptions', redemptionsRouter(config))
  app.use('/api/analytics', analyticsRouter(config))

  // Serve studio UI (built by Vite into dist/ui)
  const uiPath = path.join(__dirname, '../ui/dist')
  app.use(express.static(uiPath))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(uiPath, 'index.html'))
  })

  return app
}
