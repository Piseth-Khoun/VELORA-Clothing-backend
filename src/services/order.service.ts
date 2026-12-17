import * as orderRepository from '../repositories/order.repository.js'
import { AppError } from '../utils/app-error.js'

export async function placeOrder(userId: string, address: Record<string, string>, paymentMethod: string, couponCode?: string) {
  if (paymentMethod !== 'cod') {
    throw new AppError(503, 'ABA PayWay and KHQR are not enabled. Configure a verified merchant integration before accepting online payments.', 'PAYMENT_PROVIDER_UNAVAILABLE')
  }
  try {
    return await orderRepository.createOrder(userId, address, paymentMethod, couponCode)
  } catch (error) {
    if (error instanceof Error && /cart|stock|inventory|empty|available|coupon/i.test(error.message)) throw new AppError(409, error.message, 'CHECKOUT_CONFLICT')
    throw error
  }
}
