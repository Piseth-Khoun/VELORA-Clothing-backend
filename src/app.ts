import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error-handler.js'
import { AppError } from './utils/app-error.js'
import { apiRouter } from './routes/index.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({
    origin: env.FRONTEND_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }))
  app.use(express.json({ limit: '1mb' }))
  app.use('/api/v1', apiRouter)
  app.use((_req, _res, next) => next(new AppError(404, 'Route not found.', 'NOT_FOUND')))
  app.use(errorHandler)
  return app
}

export const app = createApp()
