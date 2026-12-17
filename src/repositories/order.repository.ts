import { getSupabase } from '../config/supabase.js'
import { env } from '../config/env.js'

const orderSelection = '*, order_items(id,product_name,variant_label,quantity,unit_price_usd), payments(id,status,method)'

export async function getOrCreateCart(userId: string) {
  const { data, error } = await getSupabase().from('carts').upsert({ user_id: userId }, { onConflict: 'user_id' }).select('id').single()
  if (error) throw error
  return data.id as string
}

export async function readCart(userId: string) {
  const cartId = await getOrCreateCart(userId)
  const { data, error } = await getSupabase().from('carts').select('id,items:cart_items(id,quantity,variant_id,product_variants(id,size,color,sku,stock_quantity,price_usd,products(*,images:product_images(*),variants:product_variants(*),categories(name,slug))))').eq('id', cartId).single()
  if (error) throw error
  return data
}

export async function addCartItem(userId: string, variantId: string, quantity: number) {
  const { error } = await getSupabase().rpc('change_cart_item', {
    p_user_id: userId,
    p_action: 'add',
    p_variant_id: variantId,
    p_item_id: null,
    p_quantity: quantity,
  })
  if (error) throw error
  return readCart(userId)
}

export async function updateCartItem(userId: string, itemId: string, quantity: number) {
  const { error } = await getSupabase().rpc('change_cart_item', {
    p_user_id: userId,
    p_action: 'update',
    p_variant_id: null,
    p_item_id: itemId,
    p_quantity: quantity,
  })
  if (error) throw error
  return readCart(userId)
}

export async function removeCartItem(userId: string, itemId: string) {
  const { error } = await getSupabase().rpc('change_cart_item', {
    p_user_id: userId,
    p_action: 'remove',
    p_variant_id: null,
    p_item_id: itemId,
    p_quantity: null,
  })
  if (error) throw error
  return readCart(userId)
}

export async function createOrder(userId: string, address: Record<string, string>, paymentMethod: string, couponCode?: string) {
  const { data, error } = await getSupabase().rpc('checkout_order', {
    p_user_id: userId,
    p_shipping_address: address,
    p_payment_method: paymentMethod,
    p_usd_to_khr: env.USD_TO_KHR,
    p_coupon_code: couponCode ?? null,
  })
  if (error) throw error
  return getOrder(userId, String(data))
}

export async function listOrders(userId: string) {
  const { data, error } = await getSupabase().from('orders').select(orderSelection).eq('user_id', userId).order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getOrder(userId: string, id: string) {
  const { data, error } = await getSupabase().from('orders').select(orderSelection).eq('id', id).eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data
}

export async function updateOrderStatus(id: string, status: string) {
  const db = getSupabase()
  const { data: updatedId, error } = await db.rpc('manage_order_status', {
    p_order_id: id,
    p_status: status,
    p_shipping_carrier: null,
    p_tracking_number: null,
  })
  if (error) throw error
  const { data, error: fetchError } = await db.from('orders').select(orderSelection).eq('id', String(updatedId)).maybeSingle()
  if (fetchError) throw fetchError
  return data
}

export async function updateOrderShipping(id: string, carrier: string, trackingNumber: string) {
  const db = getSupabase()
  const { data: updatedId, error } = await db.rpc('manage_order_status', {
    p_order_id: id,
    p_status: 'shipped',
    p_shipping_carrier: carrier,
    p_tracking_number: trackingNumber,
  })
  if (error) throw error
  const { data, error: fetchError } = await db.from('orders').select(orderSelection).eq('id', String(updatedId)).maybeSingle()
  if (fetchError) throw fetchError
  return data
}

export async function adminDashboard() {
  const db = getSupabase()
  const [orders, customers, products, revenue] = await Promise.all([
    db.from('orders').select('id', { count: 'exact', head: true }),
    db.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
    db.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
    db.from('orders').select('total_usd').not('status', 'eq', 'cancelled'),
  ])
  for (const result of [orders, customers, products, revenue]) if (result.error) throw result.error
  const totalRevenue = (revenue.data ?? []).reduce((sum, item) => sum + Number(item.total_usd), 0)
  return { orders: orders.count ?? 0, customers: customers.count ?? 0, active_products: products.count ?? 0, revenue_usd: Math.round(totalRevenue * 100) / 100 }
}
