-- Server-side checkout: orders are priced and created by
-- create_checkout_order, with the exact Paystack split kept in a table only
-- the service role can read. Adds refunds and lets brands read their own
-- notifications.

-- Orders ---------------------------------------------------------------------
-- Cancellation now happens per line, so an order is pending, paid or
-- abandoned (a newer checkout replaced it before it was paid).
update public.orders set status = 'abandoned' where status = 'cancelled';

alter table public.orders
  drop constraint orders_status_check,
  add constraint orders_status_check check (status in ('pending', 'paid', 'abandoned')),
  add column subtotal_amount numeric,
  add column delivery_amount numeric,
  add column delivery_by_brand jsonb not null default '{}'::jsonb,
  add column amount_paid numeric,
  add column paid_at timestamptz,
  add column review_reason text
    constraint orders_review_reason_check check (review_reason in ('amount_mismatch', 'paid_after_replaced')),
  add column reviewed_at timestamptz;

create unique index orders_paystack_reference_key on public.orders (paystack_reference);

-- The split sent to Paystack, per brand. Customers can read their own orders,
-- so this lives apart from them: it holds commission rates and subaccount
-- codes. RLS is on with no policies, so only the service role reads it.
create table public.order_split_plans (
  order_id uuid primary key references public.orders (id) on delete cascade,
  plan jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.order_split_plans enable row level security;
revoke all on public.order_split_plans from public, anon, authenticated;
grant select, insert, update, delete on public.order_split_plans to service_role;

-- Refunds --------------------------------------------------------------------
create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  brand_id uuid references public.brands (id) on delete set null,
  amount numeric not null check (amount > 0),
  includes_delivery boolean not null default false,
  -- What to recover from the brand if Paystack charges the refund to Drape.
  brand_share_amount numeric not null default 0,
  reason text not null check (reason in ('brand_cancelled', 'sold_out', 'payment_review')),
  status text not null default 'to_approve'
    check (status in ('to_approve', 'processing', 'refunded', 'failed')),
  -- The refund reference sent to Paystack (refunds.id, or refunds.id-N for
  -- the Nth retry after a failure), echoed back in refund webhooks as
  -- data.reference. Set by claim_refund_attempt before Paystack is called.
  paystack_refund_id text unique,
  -- Retries after Paystack failed the refund.
  attempt integer not null default 0,
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create index refunds_order_id_idx on public.refunds (order_id);
create index refunds_brand_id_idx on public.refunds (brand_id);
create index refunds_status_idx on public.refunds (status);

alter table public.refunds enable row level security;
revoke all on public.refunds from public, anon, authenticated;
grant select on public.refunds to authenticated;
grant select, insert, update, delete on public.refunds to service_role;

create policy "Refunds visible to the customer, the brand or an admin"
  on public.refunds
  for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = refunds.order_id and o.customer_id = (select auth.uid())
    )
    or brand_id = (select auth.uid())
    or exists (select 1 from public.admins where id = (select auth.uid()))
  );

-- Order lines and splits -------------------------------------------------------
alter table public.order_items
  add column variant_label text,
  add column commission_amount numeric,
  add column refund_id uuid references public.refunds (id) on delete set null;

create index order_items_refund_id_idx on public.order_items (refund_id);

alter table public.payment_splits
  add column delivery_amount numeric not null default 0;

-- Notifications reach brands ---------------------------------------------------
create policy "Brands can view their own notifications"
  on public.notifications
  for select
  to authenticated
  using ((select auth.uid()) = brand_id);

-- create_checkout_order --------------------------------------------------------
-- Prices the customer's product cart rows, checks them, and saves a pending
-- order, its lines and the split plan. Money math is in kobo integers:
--   line commission = round(line_kobo * rate / 100), summed per brand
--   share = items - commission + delivery (0 when all the brand's lines ship free)
-- Raises a coded error, and saves nothing, when the cart can't be paid for.
create function public.create_checkout_order(_customer_id uuid, _address jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Paystack accepted 30, 50 and 100 subaccounts in one split (Task 1,
  -- 2026-12-09); 30 is the largest count whose stored split was checked.
  max_brands constant integer := 30;
  _email text;
  _order_id uuid := gen_random_uuid();
  _bad record;
  _plan jsonb;
  _delivery_by_brand jsonb;
  _brand_count integer;
  _items_kobo bigint;
  _commission_kobo bigint;
  _delivery_kobo bigint;
  _total_kobo bigint;
  _fee_kobo bigint;
begin
  select coalesce(c.email, u.email)
  into _email
  from public.customers c
  left join auth.users u on u.id = c.id
  where c.id = _customer_id;

  if not found or _email is null then
    raise exception 'NOT_ALLOWED';
  end if;

  -- One checkout at a time per customer (two tabs, a double click). Released
  -- when the transaction ends.
  perform pg_advisory_xact_lock(hashtextextended('checkout:' || _customer_id::text, 0));

  -- Hold the products and variants steady while the cart is priced.
  perform 1 from public.products
  where id in (
    select item_id from public.cart
    where user_id = _customer_id and item_type = 'product'
  )
  for share;

  perform 1 from public.product_variants
  where id in (
    select variant_id from public.cart
    where user_id = _customer_id and item_type = 'product' and variant_id is not null
  )
  for share;

  drop table if exists pg_temp.checkout_lines;
  create temp table checkout_lines on commit drop as
  select
    p.id as product_id,
    p.name as product_name,
    p.brand_id,
    b.name as brand_name,
    (b.status = 'approved' and b.payouts_ready and bp.brand_id is not null) as brand_ok,
    bp.subaccount_code,
    bp.commission_rate,
    b.delivery_fee,
    coalesce(p.free_shipping, false) as free_shipping,
    c.variant_id,
    (c.variant_id is null or coalesce(v.product_id = p.id, false)) as variant_ok,
    (c.variant_id is null and exists (
      select 1 from public.product_variants pv where pv.product_id = p.id
    )) as variant_missing,
    nullif(concat_ws(' / ', v.size, v.color), '') as variant_label,
    c.quantity,
    greatest(
      case when c.variant_id is not null then v.stock_quantity else p.stock_quantity end,
      0
    ) as available,
    round(coalesce(v.price_override, p.price) * 100)::bigint as unit_kobo
  from public.cart c
  join public.products p on p.id = c.item_id
  join public.brands b on b.id = p.brand_id
  left join public.brand_payouts bp on bp.brand_id = b.id
  left join public.product_variants v on v.id = c.variant_id
  where c.user_id = _customer_id
    and c.item_type = 'product'
    and c.quantity > 0;

  if not exists (select 1 from pg_temp.checkout_lines) then
    raise exception 'EMPTY_CART';
  end if;

  if exists (select 1 from pg_temp.checkout_lines where not variant_ok) then
    raise exception 'INVALID_VARIANT';
  end if;

  if exists (select 1 from pg_temp.checkout_lines where variant_missing) then
    raise exception 'VARIANT_REQUIRED';
  end if;

  select brand_name into _bad
  from pg_temp.checkout_lines
  where not brand_ok
  order by brand_name
  limit 1;
  if found then
    raise exception 'NOT_TAKING_ORDERS:%', _bad.brand_name;
  end if;

  select product_name, available into _bad
  from pg_temp.checkout_lines
  where quantity > available
  order by product_name
  limit 1;
  if found then
    raise exception 'OUT_OF_STOCK:%:%', _bad.product_name, _bad.available;
  end if;

  with lines as (
    select
      brand_id,
      brand_name,
      subaccount_code,
      commission_rate,
      delivery_fee,
      free_shipping,
      unit_kobo * quantity as line_kobo,
      round(unit_kobo * quantity * commission_rate / 100)::bigint as commission_kobo
    from pg_temp.checkout_lines
  ),
  brands as (
    select
      brand_id,
      min(brand_name) as brand_name,
      min(subaccount_code) as subaccount_code,
      min(commission_rate) as commission_rate,
      sum(line_kobo)::bigint as items_kobo,
      sum(commission_kobo)::bigint as commission_kobo,
      case when bool_and(free_shipping) then 0
           else round(min(delivery_fee) * 100)::bigint end as delivery_kobo
    from lines
    group by brand_id
  )
  select
    jsonb_agg(jsonb_build_object(
      'brand_id', brand_id,
      'subaccount_code', subaccount_code,
      'commission_rate', commission_rate,
      'items_kobo', items_kobo,
      'commission_kobo', commission_kobo,
      'delivery_kobo', delivery_kobo,
      'share_kobo', items_kobo - commission_kobo + delivery_kobo
    ) order by brand_name),
    jsonb_object_agg(brand_id::text, trim_scale(delivery_kobo / 100.0)),
    count(*),
    sum(items_kobo),
    sum(commission_kobo),
    sum(delivery_kobo)
  into _plan, _delivery_by_brand, _brand_count, _items_kobo, _commission_kobo, _delivery_kobo
  from brands;

  if _brand_count > max_brands then
    raise exception 'TOO_MANY_BRANDS:%', max_brands;
  end if;

  _total_kobo := _items_kobo + _delivery_kobo;

  -- Paystack refuses a split that leaves the main account less than its fee:
  -- 1.5%, plus N100 from N2,500, capped at N2,000 (probed 2026-12-09).
  _fee_kobo := least(
    ceil(_total_kobo * 15 / 1000.0)::bigint
      + case when _total_kobo >= 250000 then 10000 else 0 end,
    200000
  );
  if _commission_kobo < _fee_kobo then
    raise exception 'ORDER_TOO_SMALL';
  end if;

  -- Retire the customer's earlier unpaid checkouts. A payment that still
  -- lands on one is then flagged paid_after_replaced for an admin, instead
  -- of passing as a normal second order. Checkouts held for review stay.
  update public.orders
  set status = 'abandoned', updated_at = now()
  where customer_id = _customer_id and status = 'pending' and review_reason is null;

  insert into public.orders (
    id, customer_id, status, total_amount, subtotal_amount, delivery_amount,
    delivery_by_brand, shipping_address, paystack_reference
  )
  values (
    _order_id, _customer_id, 'pending',
    round(_total_kobo / 100.0, 2), round(_items_kobo / 100.0, 2), round(_delivery_kobo / 100.0, 2),
    _delivery_by_brand, _address, _order_id::text
  );

  insert into public.order_items (
    order_id, product_id, brand_id, product_name, unit_price, quantity,
    variant_id, variant_label, commission_amount, vendor_amount, status
  )
  select
    _order_id,
    product_id,
    brand_id,
    product_name,
    round(unit_kobo / 100.0, 2),
    quantity,
    variant_id,
    variant_label,
    round(round(unit_kobo * quantity * commission_rate / 100) / 100.0, 2),
    round((unit_kobo * quantity - round(unit_kobo * quantity * commission_rate / 100)) / 100.0, 2),
    'pending'
  from pg_temp.checkout_lines;

  insert into public.order_split_plans (order_id, plan) values (_order_id, _plan);

  return jsonb_build_object(
    'order_id', _order_id,
    'reference', _order_id::text,
    'total_kobo', _total_kobo,
    'email', _email,
    'split', jsonb_build_object(
      'type', 'flat',
      'currency', 'NGN',
      'bearer_type', 'account',
      'subaccounts', (
        select jsonb_agg(jsonb_build_object(
          'subaccount', b->>'subaccount_code',
          'share', (b->>'share_kobo')::bigint
        ))
        from jsonb_array_elements(_plan) b
      )
    )
  );
end;
$$;

revoke execute on function public.create_checkout_order(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.create_checkout_order(uuid, jsonb) to service_role;

-- abandon_order ------------------------------------------------------------------
-- Marks a pending order abandoned when a newer checkout replaces it. Orders
-- held for review are left for an admin.
create function public.abandon_order(_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders
  set status = 'abandoned', updated_at = now()
  where id = _order_id
    and status = 'pending'
    and review_reason is null;
end;
$$;

revoke execute on function public.abandon_order(uuid) from public, anon, authenticated;
grant execute on function public.abandon_order(uuid) to service_role;
