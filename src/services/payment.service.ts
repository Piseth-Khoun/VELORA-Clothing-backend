import { getSupabase } from '../config/supabase.js'
import { AppError } from '../utils/app-error.js'

export async function createPayment(method: string) {
  if (method === 'cod') throw new AppError(400, 'Cash on delivery is selected when creating an order.', 'PAYMENT_METHOD_INVALID')
  if (method === 'khqr') throw new AppError(503, 'KHQR payments are not enabled. Configure a verified Bakong merchant integration first.', 'PAYMENT_PROVIDER_UNAVAILABLE')
  throw new AppError(503, 'The payment provider integration is not configured. No payment has been created.', 'PAYMENT_PROVIDER_UNAVAILABLE')
}

export async function getPayment(userId: string, paymentId: string) {
  const { data, error } = await getSupabase().from('payments').select('id,order_id,method,status,amount_usd,currency,created_at').eq('id', paymentId).maybeSingle()
  if (error) throw error
  if (!data) return null
  const { data: order, error: orderError } = await getSupabase().from('orders').select('user_id').eq('id', data.order_id).single()
  if (orderError) throw orderError
  if (order.user_id !== userId) throw new AppError(404, 'Payment not found.', 'NOT_FOUND')
  return data
}
