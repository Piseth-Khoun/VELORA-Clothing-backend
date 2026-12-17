import type { Request } from 'express'
import { AppError } from './app-error.js'

export function routeParam(req: Request, name: string) {
  const value = req.params[name]
  if (typeof value !== 'string' || value.length === 0) throw new AppError(400, `The ${name} route parameter is invalid.`, 'INVALID_ROUTE_PARAMETER')
  return value
}
