import { Router } from 'express'
import * as auth from '../controllers/auth.controller.js'
import * as catalog from '../controllers/catalog.controller.js'
import * as order from '../controllers/order.controller.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { asyncHandler } from '../utils/async-handler.js'
import {
  cartItemSchema,
  cartUpdateSchema,
  categorySchema,
  checkoutSchema,
  couponAdminSchema,
  couponAdminUpdateSchema,
  couponSchema,
  forgotPasswordSchema,
  inventoryUpdateSchema,
  loginSchema,
  orderStatusSchema,
  productInputSchema,
  productUpdateSchema,
  paymentSchema,
  refreshTokenSchema,
  registerSchema,
  resetPasswordSchema,
  reviewSchema,
  shippingUpdateSchema,
  wishlistSchema,
} from '../validators/schemas.js'
import { getSupabase } from '../config/supabase.js'
import { AppError } from '../utils/app-error.js'

export const apiRouter = Router()
const protectedRoute = [requireAuth]
const adminRoute = [requireAuth, requireAdmin]

apiRouter.get('/health', (_req, res) => res.json({ data: { status: 'ok', service: 'offset-club-api' } }))

apiRouter.post('/auth/register', validateBody(registerSchema), asyncHandler(auth.registerCustomer))
apiRouter.post('/auth/login', validateBody(loginSchema), asyncHandler(auth.loginCustomer))
apiRouter.post('/auth/refresh', validateBody(refreshTokenSchema), asyncHandler(auth.refreshCustomerSession))
apiRouter.post('/auth/forgot-password', validateBody(forgotPasswordSchema), asyncHandler(auth.forgotPassword))
apiRouter.post('/auth/reset-password', validateBody(resetPasswordSchema), asyncHandler(auth.finishPasswordReset))
apiRouter.post('/auth/logout', ...protectedRoute, asyncHandler(auth.logoutCustomer))
apiRouter.get('/auth/me', ...protectedRoute, asyncHandler(auth.currentCustomer))
apiRouter.patch('/auth/me', ...protectedRoute, validateBody(registerSchema.pick({ full_name: true, phone: true })), asyncHandler(auth.updateCustomer))

apiRouter.get('/products', asyncHandler(catalog.listProducts))
apiRouter.get('/products/:id', asyncHandler(catalog.getProduct))
apiRouter.post('/products', ...adminRoute, validateBody(productInputSchema), asyncHandler(catalog.createProduct))
apiRouter.put('/products/:id', ...adminRoute, validateBody(productUpdateSchema), asyncHandler(catalog.updateProduct))
apiRouter.delete('/products/:id', ...adminRoute, asyncHandler(catalog.deleteProduct))
apiRouter.get('/products/:id/reviews', asyncHandler(catalog.listReviews))
apiRouter.post('/reviews', ...protectedRoute, validateBody(reviewSchema), asyncHandler(catalog.createReview))

apiRouter.get('/categories', asyncHandler(catalog.listCategories))
apiRouter.post('/categories', ...adminRoute, validateBody(categorySchema), asyncHandler(catalog.createCategory))
apiRouter.put('/categories/:id', ...adminRoute, validateBody(categorySchema), asyncHandler(catalog.updateCategory))
apiRouter.delete('/categories/:id', ...adminRoute, asyncHandler(catalog.deleteCategory))

apiRouter.get('/cart', ...protectedRoute, asyncHandler(order.readCart))
apiRouter.post('/cart/items', ...protectedRoute, validateBody(cartItemSchema), asyncHandler(order.addCartItem))
apiRouter.put('/cart/items/:id', ...protectedRoute, validateBody(cartUpdateSchema), asyncHandler(order.updateCartItem))
apiRouter.delete('/cart/items/:id', ...protectedRoute, asyncHandler(order.removeCartItem))

apiRouter.post('/orders', ...protectedRoute, validateBody(checkoutSchema), asyncHandler(order.createOrder))
apiRouter.get('/orders', ...protectedRoute, asyncHandler(order.listOrders))
apiRouter.get('/orders/:id', ...protectedRoute, asyncHandler(order.getOrder))
apiRouter.patch('/orders/:id/status', ...adminRoute, validateBody(orderStatusSchema), asyncHandler(order.updateOrderStatus))
apiRouter.patch('/orders/:id/shipping', ...adminRoute, validateBody(shippingUpdateSchema), asyncHandler(order.updateShipping))

apiRouter.post('/payments/create', ...protectedRoute, validateBody(paymentSchema), asyncHandler(order.createPayment))
apiRouter.post('/payments/webhook', asyncHandler(order.paymentWebhook))
apiRouter.get('/payments/:id', ...protectedRoute, asyncHandler(order.getPayment))

apiRouter.post('/coupons/validate', validateBody(couponSchema), asyncHandler(order.validateCoupon))
apiRouter.get('/wishlist', ...protectedRoute, asyncHandler(order.readWishlist))
apiRouter.post('/wishlist/items', ...protectedRoute, validateBody(wishlistSchema), asyncHandler(order.addWishlistItem))
apiRouter.delete('/wishlist/items/:id', ...protectedRoute, asyncHandler(order.removeWishlistItem))

apiRouter.get('/admin/dashboard', ...adminRoute, asyncHandler(order.adminDashboard))
apiRouter.get('/admin/orders', ...adminRoute, asyncHandler(order.adminOrders))
apiRouter.get('/admin/customers', ...adminRoute, asyncHandler(order.adminCustomers))
apiRouter.get('/admin/inventory', ...adminRoute, asyncHandler(order.adminInventory))
apiRouter.put('/admin/inventory/:id', ...adminRoute, validateBody(inventoryUpdateSchema), asyncHandler(order.updateInventory))
apiRouter.get('/admin/coupons', ...adminRoute, asyncHandler(order.listCoupons))
apiRouter.post('/admin/coupons', ...adminRoute, validateBody(couponAdminSchema), asyncHandler(order.createCoupon))
apiRouter.patch('/admin/coupons/:id', ...adminRoute, validateBody(couponAdminUpdateSchema), asyncHandler(order.updateCoupon))
apiRouter.delete('/admin/coupons/:id', ...adminRoute, asyncHandler(order.deleteCoupon))

apiRouter.get('/admin/storage', ...adminRoute, asyncHandler(async (_req, res) => {
  const { data, error } = await getSupabase().storage.from('product-images').list()
  if (error) throw error
  res.json({ data })
}))
