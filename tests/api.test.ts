import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { couponAdminSchema, couponAdminUpdateSchema } from '../src/validators/schemas.js'

const app = createApp()

describe('REST API', () => {
  it('validates full coupons without invoking refinements during partial updates', () => {
    expect(couponAdminUpdateSchema.parse({ is_active: false })).toEqual({ is_active: false })
    expect(couponAdminSchema.safeParse({ code: 'SAVE', discount_type: 'percent', discount_value: 101 }).success).toBe(false)
  })

  it('reports the API health without requiring database credentials', async () => {
    const response = await request(app).get('/api/v1/health')
    expect(response.status).toBe(200)
    expect(response.body.data).toEqual({ status: 'ok', service: 'offset-club-api' })
  })

  it('rejects invalid registration data before reaching Supabase', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({ email: 'not-an-email', password: 'short' })
    expect(response.status).toBe(400)
    expect(response.body.error).toBe('VALIDATION_ERROR')
    expect(response.body.details.length).toBeGreaterThan(0)
  })

  it('requires a valid bearer session for the customer cart', async () => {
    const response = await request(app).get('/api/v1/cart')
    expect(response.status).toBe(401)
    expect(response.body.error).toBe('UNAUTHENTICATED')
  })

  it('returns a consistent JSON 404 for unknown routes', async () => {
    const response = await request(app).get('/api/v1/not-a-route')
    expect(response.status).toBe(404)
    expect(response.body.error).toBe('NOT_FOUND')
  })
})
