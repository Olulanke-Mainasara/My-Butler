-- Confirms Paystack payments exactly once, and the admin review and refund
-- status functions. All service-role only: the callback, webhook and admin
-- routes call them after checking with Paystack.

-- confirm_order_payment ----------------------------------------------------------
-- Called by both the checkout callback and the charge.success webhook, often
-- at the same moment. The row lock on the order makes the second caller wait
-- and then return 'already_paid', so stock and splits are written once.
-- Returns 'paid', 'already_paid', 'mismatch' or 'not_found'.
create function public.confirm_order_payment(
  _reference text,
  _amount_kobo bigint,
  _currency text,
  _paid_at timestamptz
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  _order public.orders%rowtype;
  _item record;
  _brand record;
  _rows integer;
  _sold_out boolean := false;
  _delivery numeric;
  _refund_id uuid;
  _order_no text;
begin
  select * into _order
  from public.orders
  where paystack_reference = _reference
  for update;

  if not found then
    return 'not_found';
  end if;

  if _order.status = 'paid' then
    return 'already_paid';
  end if;

  -- Paystack took a different amount or currency than the order expects:
  -- record what arrived and hold the order for an admin.
  if _amount_kobo is distinct from round(_order.total_amount * 100)::bigint
     or upper(coalesce(_currency, '')) <> 'NGN' then
    update public.orders
    set amount_paid = round(_amount_kobo / 100.0, 2),
        review_reason = 'amount_mismatch',
        updated_at = now()
    where id = _order.id;
    return 'mismatch';
  end if;

  update public.orders
  set status = 'paid',
      amount_paid = round(_amount_kobo / 100.0, 2),
      paid_at = coalesce(_paid_at, now()),
      -- A newer checkout replaced this order before the payment landed.
      review_reason = case when _order.status = 'abandoned' then 'paid_after_replaced' else review_reason end,
      updated_at = now()
  where id = _order.id;

  -- Take stock line by line, in a fixed order so concurrent confirmations
  -- of different orders lock products the same way. A line whose stock ran
  -- out since checkout is cancelled and refunded instead.
  for _item in
    select id, product_id, variant_id, variant_label, quantity
    from public.order_items
    where order_id = _order.id and status = 'pending'
    order by product_id, variant_id
  loop
    if _item.variant_id is not null then
      update public.product_variants
      set stock_quantity = stock_quantity - _item.quantity, updated_at = now()
      where id = _item.variant_id and stock_quantity >= _item.quantity;
      get diagnostics _rows = row_count;
    elsif _item.variant_label is not null then
      -- The variant was deleted after checkout.
      _rows := 0;
    else
      update public.products
      set stock_quantity = stock_quantity - _item.quantity, updated_at = now()
      where id = _item.product_id and stock_quantity >= _item.quantity;
      get diagnostics _rows = row_count;
    end if;

    if _rows = 0 then
      update public.order_items set status = 'cancelled' where id = _item.id;
      _sold_out := true;
    end if;
  end loop;

  -- One sold_out refund per brand. Delivery is refunded too when the brand
  -- has nothing left to ship in this order.
  if _sold_out then
    for _brand in
      select
        i.brand_id,
        sum(i.unit_price * i.quantity) as items,
        sum(coalesce(i.vendor_amount, 0)) as vendor,
        not exists (
          select 1 from public.order_items j
          where j.order_id = _order.id and j.brand_id = i.brand_id and j.status <> 'cancelled'
        ) as nothing_left
      from public.order_items i
      where i.order_id = _order.id and i.status = 'cancelled' and i.refund_id is null
      group by i.brand_id
    loop
      _delivery := case
        when _brand.nothing_left
          then coalesce((_order.delivery_by_brand ->> _brand.brand_id::text)::numeric, 0)
        else 0
      end;

      insert into public.refunds (order_id, brand_id, amount, includes_delivery, brand_share_amount, reason)
      values (_order.id, _brand.brand_id, _brand.items + _delivery, _delivery > 0, _brand.vendor + _delivery, 'sold_out')
      returning id into _refund_id;

      update public.order_items
      set refund_id = _refund_id
      where order_id = _order.id and brand_id = _brand.brand_id and status = 'cancelled' and refund_id is null;
    end loop;
  end if;

  -- The splits Paystack actually paid, from the plan sent at checkout.
  insert into public.payment_splits (
    order_id, brand_id, subaccount_code, gross_amount, commission_amount, net_amount, delivery_amount
  )
  select
    _order.id,
    (b->>'brand_id')::uuid,
    b->>'subaccount_code',
    round((b->>'items_kobo')::bigint / 100.0, 2),
    round((b->>'commission_kobo')::bigint / 100.0, 2),
    round((b->>'share_kobo')::bigint / 100.0, 2),
    round((b->>'delivery_kobo')::bigint / 100.0, 2)
  from public.order_split_plans sp, jsonb_array_elements(sp.plan) b
  where sp.order_id = _order.id;

  -- Only the product and variant pairs that were ordered leave the cart:
  -- the customer may have added more in another tab while paying.
  delete from public.cart c
  using public.order_items i
  where i.order_id = _order.id
    and c.user_id = _order.customer_id
    and c.item_type = 'product'
    and c.item_id = i.product_id
    and c.variant_id is not distinct from i.variant_id;

  _order_no := upper(left(_order.id::text, 8));

  insert into public.notifications (user_id, type, title, message)
  values (
    _order.customer_id,
    'order_paid',
    'Order confirmed',
    format(
      'We''ve received your payment of ₦%s for order #%s. We''ll let you know when your items ship.',
      regexp_replace(to_char(_order.total_amount, 'FM999,999,999,990.00'), '\.00$', ''),
      _order_no
    )
  );

  insert into public.notifications (brand_id, type, title, message)
  select
    brand_id,
    'new_order',
    'New order',
    format('Order #%s has %s item(s) for you to send. Open Orders to fulfil it.', _order_no, sum(quantity))
  from public.order_items
  where order_id = _order.id and status <> 'cancelled'
  group by brand_id;

  insert into public.notifications (user_id, type, title, message)
  select
    _order.customer_id,
    'item_sold_out',
    'An item sold out',
    format(
      '%s sold out before your payment came through. We''ll refund you for it.',
      product_name || coalesce(' (' || variant_label || ')', '')
    )
  from public.order_items
  where order_id = _order.id and status = 'cancelled';

  return 'paid';
end;
$$;

revoke execute on function public.confirm_order_payment(text, bigint, text, timestamptz) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(text, bigint, text, timestamptz) to service_role;

-- create_admin_review_refund -------------------------------------------------------
-- A full refund for an order held for review. A paid duplicate order
-- (paid_after_replaced) also has its unshipped lines cancelled and their
-- stock put back, since the stock was never missing. Refunds of the order
-- still waiting for approval are replaced by this one; refunds already sent
-- to Paystack are subtracted.
create function public.create_admin_review_refund(_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  _order public.orders%rowtype;
  _item record;
  _sent numeric;
  _amount numeric;
  _brand_share numeric;
  _refund_id uuid;
begin
  select * into _order from public.orders where id = _order_id for update;

  if not found
     or _order.review_reason is null
     or _order.reviewed_at is not null
     or _order.amount_paid is null then
    raise exception 'NOT_ALLOWED';
  end if;

  select coalesce(sum(amount), 0) into _sent
  from public.refunds
  where order_id = _order_id and status in ('processing', 'refunded');

  _amount := _order.amount_paid - _sent;
  if _amount <= 0 then
    raise exception 'NOT_ALLOWED';
  end if;

  select coalesce(sum(net_amount), 0) into _brand_share
  from public.payment_splits
  where order_id = _order_id;

  insert into public.refunds (order_id, brand_id, amount, includes_delivery, brand_share_amount, reason)
  values (_order_id, null, _amount, true, _brand_share, 'payment_review')
  returning id into _refund_id;

  update public.order_items
  set refund_id = _refund_id
  where refund_id in (
    select id from public.refunds
    where order_id = _order_id and status in ('to_approve', 'failed') and id <> _refund_id
  );

  delete from public.refunds
  where order_id = _order_id and status in ('to_approve', 'failed') and id <> _refund_id;

  if _order.status = 'paid' then
    for _item in
      select id, product_id, variant_id, quantity
      from public.order_items
      where order_id = _order_id and status = 'pending'
      order by product_id, variant_id
    loop
      if _item.variant_id is not null then
        update public.product_variants
        set stock_quantity = stock_quantity + _item.quantity, updated_at = now()
        where id = _item.variant_id;
      else
        update public.products
        set stock_quantity = stock_quantity + _item.quantity, updated_at = now()
        where id = _item.product_id;
      end if;

      update public.order_items
      set status = 'cancelled', refund_id = _refund_id
      where id = _item.id;
    end loop;
  end if;

  update public.orders set reviewed_at = now(), updated_at = now() where id = _order_id;

  return _refund_id;
end;
$$;

revoke execute on function public.create_admin_review_refund(uuid) from public, anon, authenticated;
grant execute on function public.create_admin_review_refund(uuid) to service_role;

-- mark_order_reviewed ---------------------------------------------------------------
-- An admin checked an order held for review and found it fine.
create function public.mark_order_reviewed(_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders
  set reviewed_at = now(), updated_at = now()
  where id = _order_id and review_reason is not null and reviewed_at is null;
end;
$$;

revoke execute on function public.mark_order_reviewed(uuid) from public, anon, authenticated;
grant execute on function public.mark_order_reviewed(uuid) to service_role;

-- set_refund_status -----------------------------------------------------------------
-- to_approve or failed -> processing (an admin approved it and Paystack took
-- it), processing -> refunded or failed (Paystack's refund webhooks).
-- Setting the current status again does nothing, so repeated webhooks are
-- harmless. Refunded notifies the customer.
create function public.set_refund_status(
  _refund_id uuid,
  _status text,
  _paystack_refund_id text default null,
  _approved_by uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  _refund public.refunds%rowtype;
  _customer_id uuid;
begin
  select * into _refund from public.refunds where id = _refund_id for update;

  if not found then
    raise exception 'NOT_ALLOWED';
  end if;

  if _refund.status = _status then
    return;
  end if;

  if not (
    (_refund.status in ('to_approve', 'failed') and _status = 'processing')
    or (_refund.status = 'processing' and _status in ('refunded', 'failed'))
  ) then
    raise exception 'INVALID_TRANSITION';
  end if;

  update public.refunds
  set status = _status,
      paystack_refund_id = coalesce(_paystack_refund_id, paystack_refund_id),
      approved_by = case when _status = 'processing' then coalesce(_approved_by, approved_by) else approved_by end,
      approved_at = case when _status = 'processing' then now() else approved_at end
  where id = _refund_id;

  if _status = 'refunded' then
    select customer_id into _customer_id from public.orders where id = _refund.order_id;

    insert into public.notifications (user_id, type, title, message)
    values (
      _customer_id,
      'refund_sent',
      'Refund sent',
      format(
        'We''ve refunded ₦%s for order #%s. It can take up to 10 business days to reach your account.',
        regexp_replace(to_char(_refund.amount, 'FM999,999,999,990.00'), '\.00$', ''),
        upper(left(_refund.order_id::text, 8))
      )
    );
  end if;
end;
$$;

revoke execute on function public.set_refund_status(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.set_refund_status(uuid, text, text, uuid) to service_role;

-- claim_refund_attempt ---------------------------------------------------------------
-- Gives the Paystack refund attempt its reference, stored before Paystack is
-- called. Approving the same refund again (double click, two admins, a retry
-- after a failed save) gets the same reference back, and Paystack refuses a
-- second refund under it. A refund Paystack failed gets a new reference
-- (id-1, id-2, ...) and waits for approval again.
create function public.claim_refund_attempt(_refund_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  _refund public.refunds%rowtype;
  _reference text;
begin
  select * into _refund from public.refunds where id = _refund_id for update;

  if not found or _refund.status not in ('to_approve', 'failed') then
    raise exception 'NOT_ALLOWED';
  end if;

  if _refund.status = 'failed' then
    _reference := _refund.id::text || '-' || (_refund.attempt + 1);
    update public.refunds
    set attempt = attempt + 1, paystack_refund_id = _reference, status = 'to_approve'
    where id = _refund_id;
  else
    _reference := coalesce(_refund.paystack_refund_id, _refund.id::text);
    update public.refunds set paystack_refund_id = _reference where id = _refund_id;
  end if;

  return _reference;
end;
$$;

revoke execute on function public.claim_refund_attempt(uuid) from public, anon, authenticated;
grant execute on function public.claim_refund_attempt(uuid) to service_role;
