create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text not null default '',
  price_usd numeric(10,2) not null check (price_usd > 0),
  compare_at_usd numeric(10,2) check (compare_at_usd is null or compare_at_usd > 0),
  currency text not null default 'USD' check (currency = 'USD'),
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt_text text,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  color text not null,
  sku text not null unique,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  price_usd numeric(10,2) check (price_usd is null or price_usd > 0),
  created_at timestamptz not null default now(),
  unique (product_id, size, color)
);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 25),
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  phone text not null,
  address_line text not null,
  city text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_method text not null check (payment_method in ('cod', 'aba_payway', 'khqr')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  shipping_carrier text,
  tracking_number text,
  currency text not null default 'USD' check (currency = 'USD'),
  subtotal_usd numeric(10,2) not null check (subtotal_usd >= 0),
  discount_usd numeric(10,2) not null default 0 check (discount_usd >= 0),
  coupon_id uuid,
  shipping_usd numeric(10,2) not null default 0 check (shipping_usd >= 0),
  total_usd numeric(10,2) not null check (total_usd >= 0),
  total_khr bigint not null check (total_khr >= 0),
  shipping_address jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_label text not null,
  quantity integer not null check (quantity > 0),
  unit_price_usd numeric(10,2) not null check (unit_price_usd >= 0),
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method text not null check (method in ('cod', 'aba_payway', 'khqr')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  amount_usd numeric(10,2) not null check (amount_usd >= 0),
  currency text not null default 'USD' check (currency = 'USD'),
  provider_reference text unique,
  provider_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0 and (discount_type <> 'percent' or discount_value <= 100)),
  minimum_order_usd numeric(10,2) not null default 0 check (minimum_order_usd >= 0),
  maximum_uses integer check (maximum_uses is null or maximum_uses > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.orders
  add constraint orders_coupon_id_fkey foreign key (coupon_id) references public.coupons(id) on delete set null;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  title text,
  body text not null,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (wishlist_id, product_id)
);

create index products_category_active_idx on public.products(category_id, is_active, created_at desc);
create index products_featured_active_idx on public.products(is_featured, created_at desc) where is_active;
create index product_images_product_position_idx on public.product_images(product_id, position);
create index product_variants_product_stock_idx on public.product_variants(product_id, stock_quantity);
create index cart_items_cart_idx on public.cart_items(cart_id);
create index addresses_user_idx on public.addresses(user_id);
create index orders_user_created_idx on public.orders(user_id, created_at desc);
create index orders_status_created_idx on public.orders(status, created_at desc);
create index order_items_order_idx on public.order_items(order_id);
create index payments_order_idx on public.payments(order_id);
create index reviews_product_created_idx on public.reviews(product_id, created_at desc);
create index wishlist_items_wishlist_idx on public.wishlist_items(wishlist_id);

create or replace function public.change_cart_item(
  p_user_id uuid,
  p_action text,
  p_variant_id uuid default null,
  p_item_id uuid default null,
  p_quantity integer default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cart_id uuid;
  v_stock integer;
  v_current_quantity integer;
  v_changed integer;
begin
  if p_action not in ('add', 'update', 'remove') then raise exception 'Unsupported cart action'; end if;
  insert into public.carts (user_id) values (p_user_id) on conflict (user_id) do nothing;
  select id into v_cart_id from public.carts where user_id = p_user_id for update;

  if p_action = 'add' then
    select pv.stock_quantity into v_stock
      from public.product_variants pv
      join public.products p on p.id = pv.product_id and p.is_active
     where pv.id = p_variant_id
     for update of pv;
    if not found then raise exception 'That size and colour is no longer available'; end if;
    select quantity into v_current_quantity from public.cart_items where cart_id = v_cart_id and variant_id = p_variant_id;
    if coalesce(v_current_quantity, 0) + p_quantity > v_stock then
      raise exception 'There is not enough stock for that quantity';
    end if;
    insert into public.cart_items (cart_id, variant_id, quantity)
    values (v_cart_id, p_variant_id, p_quantity)
    on conflict (cart_id, variant_id) do update set quantity = cart_items.quantity + excluded.quantity;
  elsif p_action = 'update' then
    select pv.stock_quantity into v_stock
      from public.cart_items ci
      join public.product_variants pv on pv.id = ci.variant_id
     where ci.id = p_item_id and ci.cart_id = v_cart_id
     for update of pv;
    if not found then raise exception 'Cart item not found'; end if;
    if p_quantity > v_stock then raise exception 'There is not enough stock for that quantity'; end if;
    update public.cart_items set quantity = p_quantity where id = p_item_id and cart_id = v_cart_id;
  else
    delete from public.cart_items where id = p_item_id and cart_id = v_cart_id;
    get diagnostics v_changed = row_count;
    if v_changed = 0 then raise exception 'Cart item not found'; end if;
  end if;
  return v_cart_id;
end;
$$;

create or replace function public.create_catalog_product(p_product jsonb, p_images jsonb, p_variants jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product_id uuid;
begin
  insert into public.products (
    category_id, name, slug, description, price_usd, compare_at_usd, is_featured, is_active
  ) values (
    nullif(p_product ->> 'category_id', '')::uuid,
    p_product ->> 'name',
    p_product ->> 'slug',
    coalesce(p_product ->> 'description', ''),
    (p_product ->> 'price_usd')::numeric,
    nullif(p_product ->> 'compare_at_usd', '')::numeric,
    coalesce((p_product ->> 'is_featured')::boolean, false),
    coalesce((p_product ->> 'is_active')::boolean, true)
  ) returning id into v_product_id;

  insert into public.product_images (product_id, url, alt_text, position)
  select v_product_id, image.url, image.alt_text, coalesce(image.position, 0)
    from jsonb_to_recordset(coalesce(p_images, '[]'::jsonb)) as image(url text, alt_text text, position integer);

  insert into public.product_variants (product_id, size, color, sku, stock_quantity, price_usd)
  select v_product_id, variant.size, variant.color, variant.sku, variant.stock_quantity, variant.price_usd
    from jsonb_to_recordset(coalesce(p_variants, '[]'::jsonb)) as variant(
      size text, color text, sku text, stock_quantity integer, price_usd numeric
    );

  return v_product_id;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.checkout_order(p_user_id uuid, p_shipping_address jsonb, p_payment_method text, p_usd_to_khr numeric default 4100, p_coupon_code text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cart_id uuid;
  v_order_id uuid;
  v_total numeric(10,2);
  v_order_number text;
  v_rate numeric;
  v_discount numeric(10,2) := 0;
  v_line_count integer;
  v_available_count integer;
  v_coupon public.coupons%rowtype;
  v_item record;
begin
  if p_payment_method <> 'cod' then
    raise exception 'Only cash on delivery is currently enabled';
  end if;

  select id into v_cart_id from public.carts where user_id = p_user_id for update;
  if v_cart_id is null then raise exception 'Cart is empty'; end if;

  if not exists (select 1 from public.cart_items where cart_id = v_cart_id) then
    raise exception 'Cart is empty';
  end if;

  select count(*) into v_line_count from public.cart_items where cart_id = v_cart_id;
  select count(*) into v_available_count
    from public.cart_items ci
    join public.product_variants pv on pv.id = ci.variant_id
    join public.products p on p.id = pv.product_id and p.is_active
   where ci.cart_id = v_cart_id;
  if v_line_count <> v_available_count then raise exception 'Cart contains unavailable products'; end if;

  select round(sum(ci.quantity * coalesce(pv.price_usd, p.price_usd)), 2)
    into v_total
    from public.cart_items ci
    join public.product_variants pv on pv.id = ci.variant_id
    join public.products p on p.id = pv.product_id and p.is_active
   where ci.cart_id = v_cart_id;
  if v_total is null then raise exception 'Cart contains unavailable products'; end if;

  if p_coupon_code is not null and length(trim(p_coupon_code)) > 0 then
    select * into v_coupon
      from public.coupons
     where code = upper(trim(p_coupon_code))
       and is_active
       and (starts_at is null or starts_at <= now())
       and (expires_at is null or expires_at >= now())
       and (maximum_uses is null or uses_count < maximum_uses)
     for update;
    if not found or v_total < v_coupon.minimum_order_usd then
      raise exception 'Coupon is not valid for this order';
    end if;
    if v_coupon.discount_type = 'percent' then
      v_discount := least(v_total, round(v_total * v_coupon.discount_value / 100, 2));
    else
      v_discount := least(v_total, v_coupon.discount_value);
    end if;
  end if;

  insert into public.addresses (user_id, full_name, phone, address_line, city)
  values (
    p_user_id,
    p_shipping_address ->> 'full_name',
    p_shipping_address ->> 'phone',
    p_shipping_address ->> 'address_line',
    p_shipping_address ->> 'city'
  );

  v_order_number := 'OC-' || to_char(now() at time zone 'UTC', 'YYYYMMDD') || '-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));
  v_rate := p_usd_to_khr;
  insert into public.orders (order_number, user_id, payment_method, subtotal_usd, discount_usd, coupon_id, total_usd, total_khr, shipping_address)
  values (v_order_number, p_user_id, p_payment_method, v_total, v_discount, v_coupon.id, v_total - v_discount, round((v_total - v_discount) * v_rate), p_shipping_address)
  returning id into v_order_id;

  for v_item in
    select ci.quantity, pv.id as variant_id, pv.stock_quantity, pv.size, pv.color,
           p.id as product_id, p.name, coalesce(pv.price_usd, p.price_usd) as unit_price
      from public.cart_items ci
      join public.product_variants pv on pv.id = ci.variant_id
      join public.products p on p.id = pv.product_id and p.is_active
     where ci.cart_id = v_cart_id
     for update of pv
  loop
    if v_item.stock_quantity < v_item.quantity then
      raise exception 'Insufficient inventory for % (% / %)', v_item.name, v_item.size, v_item.color;
    end if;
    update public.product_variants set stock_quantity = stock_quantity - v_item.quantity where id = v_item.variant_id;
    insert into public.order_items (order_id, product_id, variant_id, product_name, variant_label, quantity, unit_price_usd)
    values (v_order_id, v_item.product_id, v_item.variant_id, v_item.name, v_item.size || ' / ' || v_item.color, v_item.quantity, v_item.unit_price);
  end loop;

  insert into public.payments (order_id, method, status, amount_usd)
  values (v_order_id, p_payment_method, 'pending', v_total - v_discount);
  if v_coupon.id is not null then
    update public.coupons set uses_count = uses_count + 1 where id = v_coupon.id;
  end if;
  delete from public.cart_items where cart_id = v_cart_id;
  return v_order_id;
end;
$$;

create or replace function public.manage_order_status(
  p_order_id uuid,
  p_status text,
  p_shipping_carrier text default null,
  p_tracking_number text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if p_status = v_order.status and p_status <> 'shipped' then return v_order.id; end if;

  if p_status = 'confirmed' and v_order.status <> 'pending' then
    raise exception 'Only pending orders can be confirmed';
  elsif p_status = 'processing' and v_order.status <> 'confirmed' then
    raise exception 'Only confirmed orders can be processed';
  elsif p_status = 'shipped' then
    if v_order.status not in ('processing', 'shipped') then raise exception 'Only processing orders can be shipped'; end if;
    if v_order.status = 'processing' and (nullif(trim(p_shipping_carrier), '') is null or nullif(trim(p_tracking_number), '') is null) then
      raise exception 'Carrier and tracking number are required';
    end if;
  elsif p_status = 'delivered' and v_order.status <> 'shipped' then
    raise exception 'Only shipped orders can be marked delivered';
  elsif p_status = 'cancelled' and v_order.status not in ('pending', 'confirmed', 'processing') then
    raise exception 'This order can no longer be cancelled';
  elsif p_status not in ('confirmed', 'processing', 'shipped', 'delivered', 'cancelled') then
    raise exception 'Unsupported order status';
  end if;

  if p_status = 'cancelled' then
    for v_item in select variant_id, quantity from public.order_items where order_id = v_order.id and variant_id is not null
    loop
      update public.product_variants set stock_quantity = stock_quantity + v_item.quantity where id = v_item.variant_id;
    end loop;
    if v_order.coupon_id is not null then
      update public.coupons set uses_count = greatest(0, uses_count - 1) where id = v_order.coupon_id;
    end if;
  end if;

  update public.orders
     set status = p_status,
         shipping_carrier = coalesce(nullif(trim(p_shipping_carrier), ''), shipping_carrier),
         tracking_number = coalesce(nullif(trim(p_tracking_number), ''), tracking_number),
         updated_at = now()
   where id = v_order.id;
  return v_order.id;
end;
$$;

revoke all on function public.checkout_order(uuid, jsonb, text, numeric, text) from public, anon, authenticated;
grant execute on function public.checkout_order(uuid, jsonb, text, numeric, text) to service_role;
revoke all on function public.manage_order_status(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.manage_order_status(uuid, text, text, text) to service_role;
revoke all on function public.change_cart_item(uuid, text, uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.change_cart_item(uuid, text, uuid, uuid, integer) to service_role;
revoke all on function public.create_catalog_product(jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_catalog_product(jsonb, jsonb, jsonb) to service_role;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.coupons enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;

create policy "Profiles are readable by owner and admins" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "Profiles are editable by owner" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = 'customer');
create policy "Categories are public" on public.categories for select using (true);
create policy "Admins manage categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "Active products are public" on public.products for select using (is_active or public.is_admin());
create policy "Admins manage products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "Product images are public" on public.product_images for select using (true);
create policy "Admins manage product images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());
create policy "Variants of active products are public" on public.product_variants for select using (exists (select 1 from public.products p where p.id = product_id and (p.is_active or public.is_admin())));
create policy "Admins manage variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());
create policy "Carts are private to owner" on public.carts for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
create policy "Cart items are private to owner" on public.cart_items for all using (exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin()))) with check (exists (select 1 from public.carts c where c.id = cart_id and (c.user_id = auth.uid() or public.is_admin())));
create policy "Addresses are private to owner" on public.addresses for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
create policy "Orders are readable by owner and admins" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "Order items are readable by owner and admins" on public.order_items for select using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));
create policy "Payments are readable by order owner and admins" on public.payments for select using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));
create policy "Active coupons are public" on public.coupons for select using (is_active or public.is_admin());
create policy "Admins manage coupons" on public.coupons for all using (public.is_admin()) with check (public.is_admin());
create policy "Reviews are public" on public.reviews for select using (true);
create policy "Customers manage own reviews" on public.reviews for insert with check (user_id = auth.uid());
create policy "Customers update own reviews" on public.reviews for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Customers delete own reviews" on public.reviews for delete using (user_id = auth.uid());
create policy "Wishlists are private to owner" on public.wishlists for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
create policy "Wishlist items are private to owner" on public.wishlist_items for all using (exists (select 1 from public.wishlists w where w.id = wishlist_id and (w.user_id = auth.uid() or public.is_admin()))) with check (exists (select 1 from public.wishlists w where w.id = wishlist_id and (w.user_id = auth.uid() or public.is_admin())));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "Product images are publicly readable" on storage.objects for select using (bucket_id = 'product-images');
create policy "Admins upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy "Admins update product images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and public.is_admin()) with check (bucket_id = 'product-images' and public.is_admin());

grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant select on all tables in schema public to anon, authenticated;
