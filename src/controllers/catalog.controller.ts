import type { Request, Response } from 'express'
import { getSupabase } from '../config/supabase.js'
import * as catalog from '../repositories/catalog.repository.js'
import { AppError } from '../utils/app-error.js'
import { routeParam } from '../utils/route-param.js'

export async function listProducts(req: Request, res: Response) {
  const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 100)
  const featured = req.query.featured === undefined ? undefined : req.query.featured === 'true'
  const search = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : undefined
  const sortValue = typeof req.query.sort === 'string' ? req.query.sort : 'new'
  const sort = ['new', 'price_asc', 'price_desc'].includes(sortValue) ? sortValue : 'new'
  const data = await catalog.listProducts({ category: typeof req.query.category === 'string' ? req.query.category : undefined, featured, search, sort, limit })
  res.json({ data })
}

export async function getProduct(req: Request, res: Response) {
  const data = await catalog.getProduct(routeParam(req, 'id'))
  if (!data) throw new AppError(404, 'Product not found.', 'NOT_FOUND')
  res.json({ data })
}

export async function createProduct(req: Request, res: Response) {
  res.status(201).json({ data: await catalog.createProduct(req.body) })
}

export async function updateProduct(req: Request, res: Response) {
  if (!Object.keys(req.body).length) throw new AppError(400, 'Provide at least one product field to update.', 'EMPTY_UPDATE')
  const data = await catalog.updateProduct(routeParam(req, 'id'), req.body)
  if (!data) throw new AppError(404, 'Product not found.', 'NOT_FOUND')
  res.json({ data })
}

export async function deleteProduct(req: Request, res: Response) {
  const data = await catalog.deleteProduct(routeParam(req, 'id'))
  if (!data) throw new AppError(404, 'Product not found.', 'NOT_FOUND')
  res.status(204).end()
}

export async function listCategories(_req: Request, res: Response) {
  res.json({ data: await catalog.listCategories() })
}

export async function createCategory(req: Request, res: Response) {
  res.status(201).json({ data: await catalog.createCategory(req.body) })
}

export async function updateCategory(req: Request, res: Response) {
  const data = await catalog.updateCategory(routeParam(req, 'id'), req.body)
  if (!data) throw new AppError(404, 'Category not found.', 'NOT_FOUND')
  res.json({ data })
}

export async function deleteCategory(req: Request, res: Response) {
  const data = await catalog.deleteCategory(routeParam(req, 'id'))
  if (!data) throw new AppError(404, 'Category not found.', 'NOT_FOUND')
  res.status(204).end()
}

export async function listReviews(req: Request, res: Response) {
  const { data, error } = await getSupabase().from('reviews').select('id,rating,title,body,created_at,profiles(full_name)').eq('product_id', routeParam(req, 'id')).order('created_at', { ascending: false })
  if (error) throw error
  res.json({ data })
}

export async function createReview(req: Request, res: Response) {
  const { data, error } = await getSupabase().from('reviews').insert({ ...req.body, user_id: req.user!.id }).select('id,rating,title,body,created_at').single()
  if (error) throw error
  res.status(201).json({ data })
}
