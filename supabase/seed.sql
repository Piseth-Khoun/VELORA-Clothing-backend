insert into public.categories (name, slug, description) values
  ('Tees', 'tees', 'Everyday tees, with a little edge.'),
  ('Hoodies', 'hoodies', 'Comfort-first layers for cooler evenings.'),
  ('Shirts', 'shirts', 'Relaxed shirts and easy overshirts.'),
  ('Pants', 'pants', 'Room to move, made for long days.'),
  ('Jackets', 'jackets', 'Light layers for the city.'),
  ('Accessories', 'accessories', 'The finishing touches.')
on conflict (slug) do update set name = excluded.name, description = excluded.description;

insert into public.products (category_id, name, slug, description, price_usd, compare_at_usd, is_featured, is_active)
select c.id, p.name, p.slug, p.description, p.price_usd, p.compare_at_usd, p.is_featured, true
from (values
  ('Tees', 'Studio Box Tee', 'studio-box-tee', 'A soft heavyweight cotton tee with a relaxed shoulder and clean, considered shape.', 32.00::numeric, null::numeric, true),
  ('Tees', 'Everyday Rib Tee', 'everyday-rib-tee', 'A tactile rib-knit essential that works solo or as a base layer.', 28.00::numeric, null::numeric, true),
  ('Hoodies', 'After Hours Hoodie', 'after-hours-hoodie', 'A substantial brushed-fleece layer with an easy oversized fit.', 68.00::numeric, null::numeric, true),
  ('Shirts', 'Weekend Overshirt', 'weekend-overshirt', 'A light, breathable overshirt with room to layer and thoughtful utility pockets.', 58.00::numeric, null::numeric, false),
  ('Pants', 'City Wide Trouser', 'city-wide-trouser', 'A relaxed straight-leg trouser that moves easily from weekday to weekend.', 62.00::numeric, null::numeric, true),
  ('Jackets', 'Transit Coach Jacket', 'transit-coach-jacket', 'A lightweight water-resistant shell with a clean profile and everyday details.', 78.00::numeric, null::numeric, false),
  ('Accessories', 'Daily Carry Tote', 'daily-carry-tote', 'A sturdy cotton canvas carryall sized for the things you take everywhere.', 22.00::numeric, null::numeric, false),
  ('Tees', 'Offset Logo Tee', 'offset-logo-tee', 'Our signature mark on an easy, midweight cotton jersey tee.', 30.00::numeric, null::numeric, false)
) as p(category_name, name, slug, description, price_usd, compare_at_usd, is_featured)
join public.categories c on c.name = p.category_name
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  price_usd = excluded.price_usd,
  is_featured = excluded.is_featured;

insert into public.product_images (product_id, url, alt_text, position)
select p.id, image.url, p.name || ' streetwear', image.position
from (values
  ('studio-box-tee', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=85', 0),
  ('studio-box-tee', 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1200&q=85', 1),
  ('everyday-rib-tee', 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=1200&q=85', 0),
  ('after-hours-hoodie', 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=85', 0),
  ('weekend-overshirt', 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1200&q=85', 0),
  ('city-wide-trouser', 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=1200&q=85', 0),
  ('transit-coach-jacket', 'https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=1200&q=85', 0),
  ('daily-carry-tote', 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1200&q=85', 0),
  ('offset-logo-tee', 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1200&q=85', 0)
) as image(slug, url, position)
join public.products p on p.slug = image.slug
where not exists (select 1 from public.product_images existing where existing.product_id = p.id and existing.url = image.url);

insert into public.product_variants (product_id, size, color, sku, stock_quantity)
select p.id, v.size, v.color, upper(replace(p.slug, '-', '')) || '-' || v.size || '-' || upper(replace(v.color, ' ', '')), v.stock
from public.products p
cross join (values
  ('S', 'Black', 12), ('M', 'Black', 18), ('L', 'Black', 11),
  ('S', 'White', 10), ('M', 'White', 15), ('L', 'White', 8)
) as v(size, color, stock)
where p.slug in ('studio-box-tee', 'everyday-rib-tee', 'after-hours-hoodie', 'weekend-overshirt', 'city-wide-trouser', 'transit-coach-jacket', 'offset-logo-tee')
on conflict (product_id, size, color) do nothing;

insert into public.product_variants (product_id, size, color, sku, stock_quantity)
select p.id, 'One size', 'Natural', 'DAILYCARRYTOTE-ONE', 35
from public.products p
where p.slug = 'daily-carry-tote'
on conflict (product_id, size, color) do nothing;

insert into public.coupons (code, discount_type, discount_value, minimum_order_usd, is_active)
values ('HELLO10', 'percent', 10, 50, true)
on conflict (code) do nothing;
