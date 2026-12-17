import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../utils/app-error.js'
import { env } from '../config/env.js'

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Please check the submitted information.', details: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) })
    return
  }
  if (error instanceof AppError) {
    res.status(error.status).json({ error: error.code, message: error.message })
    return
  }
  console.error(error)
  res.status(500).json({ error: 'INTERNAL_ERROR', message: env.NODE_ENV === 'production' ? 'An unexpected error occurred.' : error instanceof Error ? error.message : 'An unexpected error occurred.' })
}
