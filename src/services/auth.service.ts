import { getAuthClient, getSupabase } from '../config/supabase.js'
import { AppError } from '../utils/app-error.js'

type Credentials = { email: string; password: string }

export async function register(input: Credentials & { full_name: string; phone?: string }) {
  const { data, error } = await getAuthClient().auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: { full_name: input.full_name, phone: input.phone ?? null } },
  })
  if (error) throw new AppError(400, error.message, 'REGISTRATION_FAILED')
  if (!data.user?.email) throw new AppError(500, 'Supabase did not return a registered user.', 'REGISTRATION_FAILED')
  return {
    access_token: data.session?.access_token ?? null,
    refresh_token: data.session?.refresh_token ?? null,
    user: { id: data.user.id, email: data.user.email, full_name: input.full_name, role: 'customer' as const },
  }
}

export async function login(input: Credentials) {
  const { data, error } = await getAuthClient().auth.signInWithPassword(input)
  if (error || !data.session || !data.user) throw new AppError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS')
  const { data: profile, error: profileError } = await getSupabase().from('profiles').select('full_name,role').eq('id', data.user.id).single()
  if (profileError) throw new AppError(403, 'A customer profile is not available for this account.', 'PROFILE_REQUIRED')
  return { access_token: data.session.access_token, refresh_token: data.session.refresh_token, user: { id: data.user.id, email: data.user.email!, full_name: profile.full_name, role: profile.role } }
}

export async function refreshSession(refreshToken: string) {
  const { data, error } = await getAuthClient().auth.refreshSession({ refresh_token: refreshToken })
  if (error || !data.session) throw new AppError(401, 'Your session has expired. Sign in again.', 'SESSION_EXPIRED')
  return { access_token: data.session.access_token, refresh_token: data.session.refresh_token }
}

export async function requestPasswordReset(email: string) {
  const { error } = await getAuthClient().auth.resetPasswordForEmail(email, { redirectTo: `${process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000'}/reset-password` })
  if (error) throw new AppError(400, error.message, 'RESET_REQUEST_FAILED')
}

export async function resetPassword(tokenHash: string, password: string) {
  const client = getAuthClient()
  const { error: verifyError } = await client.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
  if (verifyError) throw new AppError(400, 'This password reset link is invalid or expired.', 'RESET_LINK_INVALID')
  const { error } = await client.auth.updateUser({ password })
  if (error) throw new AppError(400, error.message, 'PASSWORD_UPDATE_FAILED')
}
