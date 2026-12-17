import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:3000'),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  USD_TO_KHR: z.coerce.number().positive().default(4100),
  PAYWAY_MERCHANT_ID: z.string().optional(),
  PAYWAY_API_KEY: z.string().optional(),
  KHQR_MERCHANT_ACCOUNT: z.string().optional(),
})

export const env = schema.parse(process.env)

export function assertSupabaseConfigured() {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Supabase is not configured. Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.')
  }
}
