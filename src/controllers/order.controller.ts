import type { Request, Response } from 'express'
import { getSupabase } from '../config/supabase.js'
import * as orders from '../repositories/order.repository.js'
import { placeOrder } from '../services/order.service.js'
import { createPayment as createPaymentSession } from '../services/payment.service.js'
import { AppError } from '../utils/app-error.js'
import { couponAdminSchema } from '../validators/schemas.js'
import { routeParam } from '../utils/route-param.js'

function throwCartError(error: unknown): never {
  if (error instanceof Error && /not found/i.test(error.message)) throw new AppError(404, error.message, 'NOT_FOUND')
  if (error instanceof Error && /stock|available|cart/i.test(error.message)) throw new AppError(409, error.message, 'CART_CONFLICT')
  throw error
}

export async function readCart(req: Request, res: Response) {
  res.json({ data: await orders.readCart(req.user!.id) })
}

export async function addCartItem(req: Request, res: Response) {
  try {
    res.status(201).json({ data: await orders.addCartItem(req.user!.id, req.body.variant_id, req.body.quantity) })
  } catch (error) { throwCartError(error) }
}

export async function updateCartItem(req: Request, res: Response) {
  try {
    res.json({ data: await orders.updateCartItem(req.user!.id, routeParam(req, 'id'), req.body.quantity) })
  } catch (error) { throwCartError(error) }
}

export async function removeCartItem(req: Request, res: Response) {
  try {
    res.json({ data: await orders.removeCartItem(req.user!.id, routeParam(req, 'id')) })
  } catch (error) { throwCartError(error) }
}

export async function createOrder(req: Request, res: Response) {
  const order = await placeOrder(req.user!.id, req.body.address, req.body.payment_method, req.body.coupon_code)
  res.status(201).json({ data: order })
}

export async function listOrders(req: Request, res: Response) {
  res.json({ data: await orders.listOrders(req.user!.id) })
}

export async function getOrder(req: Request, res: Response) {
  const data = await orders.getOrder(req.user!.id, routeParam(req, 'id'))
  if (!data) throw new AppError(404, 'Order not found.', 'NOT_FOUND')
  res.json({ data })
}

export async function updateOrderStatus(req: Request, res: Response) {
  let data
  try {
    data = await orders.updateOrderStatus(routeParam(req, 'id'), req.body.status)
  } catch (error) {
    if (error instanceof Error && /order|status|cancel/i.test(error.message)) throw new AppError(409, error.message, 'ORDER_STATUS_CONFLICT')
    throw error
  }
  if (!data) throw new AppError(404, 'Order not found.', 'NOT_FOUND')
  res.json({ data })
}

export async function createPayment(req: Request, res: Response) {
  res.status(201).json({ data: await createPaymentSession(req.body.method) })
}

export async function paymentWebhook(_req: Request, _res: Response) {
  throw new AppError(503, 'Payment webhooks are disabled until provider signature verification is configured.', 'WEBHOOK_UNAVAILABLE')
}

export async function getPayment(req: Request, res: Response) {
  const { data, error } = await getSupabase().from('payments').select('id,order_id,method,status,amount_usd,currency,created_at').eq('id', routeParam(req, 'id')).maybeSingle()
  if (error) throw error
  if (!data) throw new AppError(404, 'Payment not found.', 'NOT_FOUND')
  const { data: order, error: orderError } = await getSupabase().from('orders').select('user_id').eq('id', data.order_id).single()
  if (orderError) throw orderError
  if (order.user_id !== req.user!.id && req.user!.role !== 'admin') throw new AppError(404, 'Payment not found.', 'NOT_FOUND')
  res.json({ data })
}

export async function validateCoupon(req: Request, res: Response) {
  const now = new Date().toISOString()
  const { data, error } = await getSupabase().from('coupons').select('code,discount_type,discount_value,minimum_order_usd,maximum_uses,uses_count,starts_at,expires_at').eq('code', req.body.code.toUpperCase()).eq('is_active', true).maybeSingle()
  if (error) throw error
  if (!data || (data.starts_at && data.starts_at > now) || (data.expires_at && data.expires_at < now) || (data.maximum_uses !== null && data.uses_count >= data.maximum_uses) || req.body.subtotal_usd < data.minimum_order_usd) {
    throw new AppError(400, 'This coupon is not valid for this order.', 'COUPON_INVALID')
  }
  const discount = data.discount_type === 'percent' ? req.body.subtotal_usd * (Number(data.discount_value) / 100) : Number(data.discount_value)
  res.json({ data: { code: data.code, discount_usd: Math.min(req.body.subtotal_usd, Math.round(discount * 100) / 100) } })
}

export async function readWishlist(req: Request, res: Response) {
  const db = getSupabase()
  const { data: wishlist, error: wishlistError } = await db.from('wishlists').upsert({ user_id: req.user!.id }, { onConflict: 'user_id' }).select('id').single()
  if (wishlistError) throw wishlistError
  const { data, error } = await db.from('wishlist_items').select('id,products(*,images:product_images(*),variants:product_variants(*),categories(name,slug))').eq('wishlist_id', wishlist.id)
  if (error) throw error
  res.json({ data })
}

export async function addWishlistItem(req: Request, res: Response) {
  const db = getSupabase()
  const { data: wishlist, error: wishlistError } = await db.from('wishlists').upsert({ user_id: req.user!.id }, { onConflict: 'user_id' }).select('id').single()
  if (wishlistError) throw wishlistError
  const { data, error } = await db.from('wishlist_items').upsert({ wishlist_id: wishlist.id, product_id: req.body.product_id }, { onConflict: 'wishlist_id,product_id' }).select('id').single()
  if (error) throw error
  res.status(201).json({ data })
}

export async function removeWishlistItem(req: Request, res: Response) {
  const { data: wishlist, error: wishlistError } = await getSupabase().from('wishlists').select('id').eq('user_id', req.user!.id).single()
  if (wishlistError && wishlistError.code !== 'PGRST116') throw wishlistError
  if (!wishlist) throw new AppError(404, 'Wishlist item not found.', 'NOT_FOUND')
  const { error } = await getSupabase().from('wishlist_items').delete().eq('wishlist_id', wishlist.id).eq('id', routeParam(req, 'id'))
  if (error) throw error
  res.status(204).end()
}

export async function adminDashboard(_req: Request, res: Response) {
  res.json({ data: await orders.adminDashboard() })
}

export async function adminOrders(_req: Request, res: Response) {
  const { data, error } = await getSupabase().from('orders').select('*,order_items(id,product_name,variant_label,quantity,unit_price_usd)').order('created_at', { ascending: false }).limit(100)
  if (error) throw error
  res.json({ data })
}

export async function adminCustomers(_req: Request, res: Response) {
  const { data, error } = await getSupabase().from('profiles').select('id,email,full_name,phone,role,created_at').eq('role', 'customer').order('created_at', { ascending: false }).limit(200)
  if (error) throw error
  res.json({ data })
}

export async function adminInventory(_req: Request, res: Response) {
  const { data, error } = await getSupabase().from('product_variants').select('id,sku,size,color,stock_quantity,products(id,name,slug)').order('stock_quantity')
  if (error) throw error
  res.json({ data })
}

export async function updateInventory(req: Request, res: Response) {
  const { data, error } = await getSupabase().from('product_variants').update({ stock_quantity: req.body.stock_quantity }).eq('id', routeParam(req, 'id')).select('id,sku,size,color,stock_quantity').maybeSingle()
  if (error) throw error
  if (!data) throw new AppError(404, 'Product variant not found.', 'NOT_FOUND')
  res.json({ data })
}

export async function updateShipping(req: Request, res: Response) {
  let data
  try {
    data = await orders.updateOrderShipping(routeParam(req, 'id'), req.body.shipping_carrier, req.body.tracking_number)
  } catch (error) {
    if (error instanceof Error && /order|status|carrier|tracking/i.test(error.message)) throw new AppError(409, error.message, 'ORDER_SHIPPING_CONFLICT')
    throw error
  }
  if (!data) throw new AppError(404, 'Order not found.', 'NOT_FOUND')
  res.json({ data })
}

export async function createCoupon(req: Request, res: Response) {
  const input = { ...req.body, code: req.body.code.toUpperCase() }
  const { data, error } = await getSupabase().from('coupons').insert(input).select('id,code,discount_type,discount_value,minimum_order_usd,maximum_uses,starts_at,expires_at,is_active').single()
  if (error) throw error
  res.status(201).json({ data })
}

export async function listCoupons(_req: Request, res: Response) {
  const { data, error } = await getSupabase().from('coupons').select('id,code,discount_type,discount_value,minimum_order_usd,maximum_uses,uses_count,starts_at,expires_at,is_active').order('created_at', { ascending: false })
  if (error) throw error
  res.json({ data })
}

export async function updateCoupon(req: Request, res: Response) {
  const input = { ...req.body }
  if (typeof input.code === 'string') input.code = input.code.toUpperCase()
  const db = getSupabase()
  const id = routeParam(req, 'id')
  const existing = await db.from('coupons').select('code,discount_type,discount_value,minimum_order_usd,maximum_uses,starts_at,expires_at,is_active').eq('id', id).maybeSingle()
  if (existing.error) throw existing.error
  if (!existing.data) throw new AppError(404, 'Coupon not found.', 'NOT_FOUND')
  const validation = couponAdminSchema.safeParse({ ...existing.data, ...input })
  if (!validation.success) throw new AppError(400, validation.error.issues[0]?.message ?? 'Invalid coupon update.', 'VALIDATION_ERROR')
  const { data, error } = await db.from('coupons').update(input).eq('id', id).select('id,code,discount_type,discount_value,minimum_order_usd,maximum_uses,uses_count,starts_at,expires_at,is_active').maybeSingle()
  if (error) throw error
  if (!data) throw new AppError(404, 'Coupon not found.', 'NOT_FOUND')
  res.json({ data })
}

export async function deleteCoupon(req: Request, res: Response) {
  const { data, error } = await getSupabase().from('coupons').delete().eq('id', routeParam(req, 'id')).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new AppError(404, 'Coupon not found.', 'NOT_FOUND')
  res.status(204).end()
}
