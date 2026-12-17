import { getSupabase } from '../config/supabase.js'

const productSelection = '*, categories(name,slug), images:product_images(*), variants:product_variants(*)'

export async function listProducts(options: { category?: string; featured?: boolean; search?: string; sort?: string; limit: number }) {
  const db = getSupabase()
  const orderBy = options.sort === 'price_asc' || options.sort === 'price_desc' ? 'price_usd' : 'created_at'
  const ascending = options.sort === 'price_asc'
  let query = db.from('products').select(productSelection).eq('is_active', true).order(orderBy, { ascending }).limit(options.limit)
  if (options.featured !== undefined) query = query.eq('is_featured', options.featured)
  if (options.search) query = query.ilike('name', `%${options.search}%`)
  if (options.category) {
    const { data: category, error } = await db.from('categories').select('id').eq('slug', options.category).maybeSingle()
    if (error) throw error
    if (!category) return []
    query = query.eq('category_id', category.id)
  }
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function getProduct(idOrSlug: string, includeInactive = false) {
  const db = getSupabase()
  let query = db.from('products').select(productSelection)
  if (!includeInactive) query = query.eq('is_active', true)
  const { data, error } = await query.eq('slug', idOrSlug).maybeSingle()
  if (error) throw error
  if (data) return data
  const byId = await db.from('products').select(productSelection).eq('id', idOrSlug).maybeSingle()
  if (byId.error) throw byId.error
  return byId.data
}

export async function createProduct(input: Record<string, unknown> & { images?: Array<Record<string, unknown>>; variants?: Array<Record<string, unknown>> }) {
  const db = getSupabase()
  const { images = [], variants = [], ...product } = input
  const { data, error } = await db.rpc('create_catalog_product', {
    p_product: product,
    p_images: images,
    p_variants: variants,
  })
  if (error) throw error
  return getProduct(String(data), true)
}

export async function updateProduct(id: string, input: Record<string, unknown>) {
  const { data, error } = await getSupabase().from('products').update(input).eq('id', id).select('id').maybeSingle()
  if (error) throw error
  if (!data) return null
  return getProduct(id, true)
}

export async function deleteProduct(id: string) {
  const { data, error } = await getSupabase().from('products').delete().eq('id', id).select('id').maybeSingle()
  if (error) throw error
  return data
}

export async function listCategories() {
  const { data, error } = await getSupabase().from('categories').select('id,name,slug,description').order('name')
  if (error) throw error
  return data
}

export async function createCategory(input: { name: string; slug: string; description?: string }) {
  const { data, error } = await getSupabase().from('categories').insert(input).select('id,name,slug,description').single()
  if (error) throw error
  return data
}

export async function updateCategory(id: string, input: { name: string; slug: string; description?: string }) {
  const { data, error } = await getSupabase().from('categories').update(input).eq('id', id).select('id,name,slug,description').maybeSingle()
  if (error) throw error
  return data
}

export async function deleteCategory(id: string) {
  const { data, error } = await getSupabase().from('categories').delete().eq('id', id).select('id').maybeSingle()
  if (error) throw error
  return data
}
