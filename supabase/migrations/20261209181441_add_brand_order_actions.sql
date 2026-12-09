-- What a brand can do with its own order lines, and its delivery fee.
-- Callable by signed-in users; each function checks the caller owns what it
-- changes.

-- update_order_item_status ------------------------------------------------------------
-- pending -> shipped -> delivered, on paid orders, by the brand that owns the
-- line. Setting the current status again does nothing (a double click).
create function public.update_order_item_status(_item_id uuid, _status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _item record;
begin
  select i.id, i.brand_id, i.status, i.product_name, i.variant_label, o.status as order_status, o.customer_id, b.name as brand_name
  into _item
  from public.order_items i
  join public.orders o on o.id = i.order_id
  join public.brands b on b.id = i.brand_id
  where i.id = _item_id
  for update of i;

  if _uid is null or not found or _item.brand_id <> _uid or _item.order_status <> 'paid' then
    raise exception 'NOT_ALLOWED';
  end if;

  if _item.status = _status then
    return;
  end if;

  if not (
    (_item.status = 'pending' and _status = 'shipped')
    or (_item.status = 'shipped' and _status = 'delivered')
  ) then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.order_items set status = _status where id = _item_id;

  if _status = 'shipped' then
    insert into public.notifications (user_id, type, title, message)
    values (
      _item.customer_id,
      'item_shipped',
      'Your item has shipped',
      format(
        '%s from %s is on its way.',
        _item.product_name || coalesce(' (' || _item.variant_label || ')', ''),
        _item.brand_name
      )
    );
  end if;
end;
$$;

revoke execute on function public.update_order_item_status(uuid, text) from public, anon;
grant execute on function public.update_order_item_status(uuid, text) to authenticated;

-- cancel_order_items ----------------------------------------------------------------------
-- The owning brand can't fulfil some unshipped lines of one paid order. The
-- lines are cancelled and one brand_cancelled refund is created for an admin
-- to approve. Delivery is refunded when no active line of the brand is left.
-- Stock isn't restored: a brand that can't fulfil usually doesn't have it.
-- Returns the refund id.
create function public.cancel_order_items(_item_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
  _count integer;
  _order public.orders%rowtype;
  _order_id uuid;
  _items numeric;
  _vendor numeric;
  _delivery numeric := 0;
  _refund_id uuid;
  _brand_name text;
  _names text;
begin
  if _uid is null or _item_ids is null or cardinality(_item_ids) = 0 then
    raise exception 'NOT_ALLOWED';
  end if;

  perform 1 from public.order_items where id = any(_item_ids) order by id for update;

  select count(*) into _count from public.order_items where id = any(_item_ids);
  if _count <> (select count(distinct x) from unnest(_item_ids) x)
     or exists (select 1 from public.order_items where id = any(_item_ids) and brand_id <> _uid) then
    raise exception 'NOT_ALLOWED';
  end if;

  if (select count(distinct order_id) from public.order_items where id = any(_item_ids)) > 1 then
    raise exception 'MIXED_ORDERS';
  end if;

  select order_id into _order_id from public.order_items where id = _item_ids[1];
  select * into _order from public.orders where id = _order_id for update;

  if _order.status <> 'paid' then
    raise exception 'NOT_ALLOWED';
  end if;

  if exists (select 1 from public.order_items where id = any(_item_ids) and status in ('shipped', 'delivered')) then
    raise exception 'ALREADY_SHIPPED';
  end if;

  if exists (select 1 from public.order_items where id = any(_item_ids) and status <> 'pending') then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.order_items set status = 'cancelled' where id = any(_item_ids);

  select sum(unit_price * quantity), sum(coalesce(vendor_amount, 0))
  into _items, _vendor
  from public.order_items
  where id = any(_item_ids);

  if not exists (
    select 1 from public.order_items
    where order_id = _order_id and brand_id = _uid and status <> 'cancelled'
  ) then
    _delivery := coalesce((_order.delivery_by_brand ->> _uid::text)::numeric, 0);
  end if;

  insert into public.refunds (order_id, brand_id, amount, includes_delivery, brand_share_amount, reason)
  values (_order_id, _uid, _items + _delivery, _delivery > 0, _vendor + _delivery, 'brand_cancelled')
  returning id into _refund_id;

  update public.order_items set refund_id = _refund_id where id = any(_item_ids);

  select name into _brand_name from public.brands where id = _uid;
  select string_agg(product_name || coalesce(' (' || variant_label || ')', ''), ', ' order by product_name)
  into _names
  from public.order_items
  where id = any(_item_ids);

  insert into public.notifications (user_id, type, title, message)
  values (
    _order.customer_id,
    'item_cancelled',
    'An item was cancelled',
    format('%s can''t send %s. We''re arranging your refund.', _brand_name, _names)
  );

  return _refund_id;
end;
$$;

revoke execute on function public.cancel_order_items(uuid[]) from public, anon;
grant execute on function public.cancel_order_items(uuid[]) to authenticated;

-- set_brand_delivery_fee --------------------------------------------------------------------
-- The calling brand's flat delivery fee in naira, 0 to 100,000.
create function public.set_brand_delivery_fee(_fee numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
begin
  if _uid is null or not exists (select 1 from public.brands where id = _uid) then
    raise exception 'NOT_ALLOWED';
  end if;

  if _fee is null or _fee < 0 or _fee > 100000 or _fee <> round(_fee, 2) then
    raise exception 'INVALID_FEE';
  end if;

  update public.brands set delivery_fee = _fee, updated_at = now() where id = _uid;
end;
$$;

revoke execute on function public.set_brand_delivery_fee(numeric) from public, anon;
grant execute on function public.set_brand_delivery_fee(numeric) to authenticated;
