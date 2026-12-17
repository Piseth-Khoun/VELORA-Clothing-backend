import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional(),
});
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
export const forgotPasswordSchema = z.object({ email: z.string().email() });
export const resetPasswordSchema = z.object({
  token_hash: z.string().min(1),
  password: z.string().min(8),
});
export const refreshTokenSchema = z.object({
  refresh_token: z.string().min(1),
});
export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(180),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(10000).default(""),
  category_id: z.string().uuid().nullable().optional(),
  price_usd: z.number().positive(),
  compare_at_usd: z.number().positive().nullable().optional(),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  images: z
    .array(
      z.object({
        url: z.string().url(),
        alt_text: z.string().max(250).optional(),
        position: z.number().int().nonnegative().default(0),
      }),
    )
    .optional(),
  variants: z
    .array(
      z.object({
        size: z.string().min(1),
        color: z.string().min(1),
        sku: z.string().min(1),
        stock_quantity: z.number().int().nonnegative(),
        price_usd: z.number().positive().nullable().optional(),
      }),
    )
    .optional(),
});
export const productUpdateSchema = productInputSchema
  .omit({ images: true, variants: true })
  .partial();
export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(1000).optional(),
});
export const cartItemSchema = z.object({
  variant_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(25),
});
export const cartUpdateSchema = z.object({
  quantity: z.number().int().min(1).max(25),
});
export const checkoutSchema = z.object({
  address: z.object({
    full_name: z.string().trim().min(2).max(120),
    phone: z.string().regex(/^(\+855|0)[0-9]{8,9}$/),
    address_line: z.string().trim().min(5).max(250),
    city: z.string().trim().min(2).max(100),
  }),
  payment_method: z.enum(["cod", "aba_payway", "khqr"]),
  coupon_code: z.string().trim().min(2).max(40).optional(),
});
const couponAdminFields = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/),
  discount_type: z.enum(["percent", "fixed"]),
  discount_value: z.number().positive(),
  minimum_order_usd: z.number().nonnegative(),
  maximum_uses: z.number().int().positive().nullable().optional(),
  starts_at: z.string().datetime().nullable().optional(),
  expires_at: z.string().datetime().nullable().optional(),
  is_active: z.boolean(),
});
export const couponAdminSchema = couponAdminFields
  .extend({
    minimum_order_usd: z.number().nonnegative().default(0),
    is_active: z.boolean().default(true),
  })
  .superRefine((coupon, context) => {
    if (coupon.discount_type === "percent" && coupon.discount_value > 100) {
      context.addIssue({
        code: "custom",
        path: ["discount_value"],
        message: "Percentage discounts cannot exceed 100.",
      });
    }
  });
export const couponAdminUpdateSchema = couponAdminFields.partial();
export const shippingUpdateSchema = z.object({
  shipping_carrier: z.string().trim().min(2).max(100),
  tracking_number: z.string().trim().min(2).max(100),
});
export const inventoryUpdateSchema = z.object({
  stock_quantity: z.number().int().nonnegative(),
});
export const orderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ]),
});
export const reviewSchema = z.object({
  product_id: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(10).max(3000),
});
export const couponSchema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal_usd: z.number().nonnegative(),
});
export const wishlistSchema = z.object({ product_id: z.string().uuid() });
export const paymentSchema = z.object({
  method: z.enum(["aba_payway", "khqr"]),
});
