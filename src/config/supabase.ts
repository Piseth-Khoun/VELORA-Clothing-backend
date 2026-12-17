import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { assertSupabaseConfigured, env } from './env.js'

let client: SupabaseClient | undefined

export function getSupabase() {
  assertSupabaseConfigured()
  client ??= createClient(env.SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  return client
}

export function getAuthClient() {
  assertSupabaseConfigured()
  return createClient(env.SUPABASE_URL!, env.SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
