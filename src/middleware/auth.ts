import type { RequestHandler } from 'express'
import { getSupabase } from '../config/supabase.js'
import { asyncHandler } from '../utils/async-handler.js'
import { AppError } from '../utils/app-error.js'

export const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const header = req.header('authorization')
  const token = header?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!token) throw new AppError(401, 'Sign in to continue.', 'UNAUTHENTICATED')

  const supabase = getSupabase()
  const { data: authData, error: authError } = await supabase.auth.getUser(token)
  if (authError || !authData.user?.email) throw new AppError(401, 'Your session is invalid or has expired.', 'INVALID_TOKEN')

  const { data: profile, error } = await supabase.from('profiles').select('role').eq('id', authData.user.id).single()
  if (error) throw new AppError(403, 'A customer profile is not available for this account.', 'PROFILE_REQUIRED')
  req.user = { id: authData.user.id, email: authData.user.email, role: profile.role }
  next()
})

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') {
    next(new AppError(403, 'Administrator access is required.', 'FORBIDDEN'))
    return
  }
  next()
}
