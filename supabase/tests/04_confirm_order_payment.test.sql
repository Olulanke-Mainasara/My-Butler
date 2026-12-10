-- confirm_order_payment records a Paystack payment exactly once, in one
-- transaction: stock, splits, cart and notifications. Plus the admin review
-- functions and set_refund_status.
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

-- Fixtures, as the test owner (same as 03): brand A = Adire House, brand B =
-- Aso-Oke Atelier, both at 10%, delivery 3000 and 1500.
update public.brands set delivery_fee = 3000 where id = 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9';
update public.brands set delivery_fee = 1500 where id = '1a26ae0d-027e-407d-86c1-2bf654a5ea10';
update public.brand_payouts set commission_rate = 10
where brand_id in ('bfa329ee-bce2-4e3f-a4c7-810674e1ace9', '1a26ae0d-027e-407d-86c1-2bf654a5ea10');

insert into public.products (id, brand_id, category_id, name, slug, description, price, specifications, features, stock_quantity)
values
  ('00000000-0000-4000-8000-000000000501', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 1, 'Confirm test PA', 'confirm-test-pa', 'test', 30000, '{}', '{}', 5),
  ('00000000-0000-4000-8000-000000000502', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 1, 'Confirm test PB', 'confirm-test-pb', 'test', 20000, '{}', '{}', 5),
  ('00000000-0000-4000-8000-000000000503', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 1, 'Confirm test P3', 'confirm-test-p3', 'test', 5000, '{}', '{}', 5);

delete from public.notifications
where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86'
   or brand_id in ('bfa329ee-bce2-4e3f-a4c7-810674e1ace9', '1a26ae0d-027e-407d-86c1-2bf654a5ea10');

-- Puts PA and PB (one each) in Ada's cart, and resets their stock to 5.
create function pg_temp.fill_cart() returns void language sql as $$
  delete from public.cart where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86';
  insert into public.cart (user_id, item_id, item_type, quantity) values
    ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000501', 'product', 1),
    ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000502', 'product', 1);
  update public.products set stock_quantity = 5
  where id in ('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000502');
$$;

create function pg_temp.stock(_id uuid) returns integer language sql as $$
  select stock_quantity from public.products where id = _id
$$;

create temp table r (name text primary key, order_id uuid, result text);
grant all on r to public;

-- Creates an order from Ada's cart as the service role, and records its id.
create function pg_temp.checkout(_name text) returns void language plpgsql as $$
begin
  set local role service_role;
  insert into r (name, order_id)
  select _name, (public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}')->>'order_id')::uuid;
  reset role;
end;
$$;

-- Confirms an order as the service role, and records the result.
create function pg_temp.confirm(_name text, _amount_kobo bigint, _currency text) returns text language plpgsql as $$
declare _result text;
begin
  set local role service_role;
  select public.confirm_order_payment((select order_id::text from r where name = _name), _amount_kobo, _currency, now())
  into _result;
  reset role;
  update r set result = _result where name = _name;
  return _result;
end;
$$;

-- first confirmation ---------------------------------------------------------
select pg_temp.fill_cart();
select pg_temp.checkout('first');

select is(pg_temp.confirm('first', 5450000, 'NGN'), 'paid', 'first confirmation pays');
select is(pg_temp.stock('00000000-0000-4000-8000-000000000501'), 4, 'first confirmation: PA stock reduced once');
select is(pg_temp.stock('00000000-0000-4000-8000-000000000502'), 4, 'first confirmation: PB stock reduced once');
select results_eq(
  $$select net_amount, delivery_amount from public.payment_splits
    where order_id = (select order_id from r where name = 'first') order by net_amount desc$$,
  $$values (30000::numeric, 3000::numeric), (19500::numeric, 1500::numeric)$$,
  'first confirmation: two splits with net and delivery');
select is(
  (select amount_paid from public.orders where id = (select order_id from r where name = 'first')),
  54500::numeric, 'first confirmation: amount_paid');
select is(
  (select count(*) from public.cart
   where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86'
     and item_id in ('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000502')),
  0::bigint, 'first confirmation: ordered cart rows are gone');
select is(
  (select count(*) from public.notifications
   where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and type = 'order_paid' and title = 'Order confirmed'),
  1::bigint, 'first confirmation: customer notified');
select is(
  (select count(*) from public.notifications
   where brand_id in ('bfa329ee-bce2-4e3f-a4c7-810674e1ace9', '1a26ae0d-027e-407d-86c1-2bf654a5ea10')
     and user_id is null and type = 'new_order' and title = 'New order'),
  2::bigint, 'first confirmation: both brands notified');

-- second confirmation ----------------------------------------------------------
select is(pg_temp.confirm('first', 5450000, 'NGN'), 'already_paid', 'second confirmation is a no-op');
select is(pg_temp.stock('00000000-0000-4000-8000-000000000501'), 4, 'second confirmation: stock unchanged');
select is(
  (select count(*) from public.payment_splits where order_id = (select order_id from r where name = 'first')),
  2::bigint, 'second confirmation: still two splits');

-- mismatches -------------------------------------------------------------------
select pg_temp.fill_cart();
select pg_temp.checkout('short');
select is(pg_temp.confirm('short', 5449900, 'NGN'), 'mismatch', 'wrong amount is held for review');
select results_eq(
  $$select status, review_reason, amount_paid from public.orders where id = (select order_id from r where name = 'short')$$,
  $$values ('pending'::text, 'amount_mismatch'::text, 54499::numeric)$$,
  'wrong amount: order stays pending with the amount Paystack received');
select is(pg_temp.stock('00000000-0000-4000-8000-000000000501'), 5, 'wrong amount: stock untouched');

select pg_temp.checkout('usd');
select is(pg_temp.confirm('usd', 5450000, 'USD'), 'mismatch', 'wrong currency is held for review');

-- sold out between checkout and payment -----------------------------------------
select pg_temp.fill_cart();
select pg_temp.checkout('soldout');
update public.products set stock_quantity = 0 where id = '00000000-0000-4000-8000-000000000502';

select is(pg_temp.confirm('soldout', 5450000, 'NGN'), 'paid', 'sold out: order still paid');
select is(
  (select status from public.order_items
   where order_id = (select order_id from r where name = 'soldout') and product_id = '00000000-0000-4000-8000-000000000502'),
  'cancelled', 'sold out: the line is cancelled');
select results_eq(
  $$select reason, status, amount, includes_delivery, brand_id from public.refunds
    where order_id = (select order_id from r where name = 'soldout')$$,
  $$values ('sold_out'::text, 'to_approve'::text, 21500::numeric, true, '1a26ae0d-027e-407d-86c1-2bf654a5ea10'::uuid)$$,
  'sold out: one refund for the line and its delivery');
select is(
  (select refund_id is not null from public.order_items
   where order_id = (select order_id from r where name = 'soldout') and product_id = '00000000-0000-4000-8000-000000000502'),
  true, 'sold out: the line points at its refund');
select is(pg_temp.stock('00000000-0000-4000-8000-000000000502'), 0, 'sold out: stock stays at 0');
select is(pg_temp.stock('00000000-0000-4000-8000-000000000501'), 4, 'sold out: the other line still takes stock');
select is(
  (select count(*) from public.notifications
   where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and type = 'item_sold_out' and title = 'An item sold out'),
  1::bigint, 'sold out: customer told about the item');

-- abandoned then paid -------------------------------------------------------------
select pg_temp.fill_cart();
select pg_temp.checkout('replaced');
set local role service_role;
select public.abandon_order((select order_id from r where name = 'replaced'));
reset role;

select is(pg_temp.confirm('replaced', 5450000, 'NGN'), 'paid', 'abandoned then paid is accepted');
select results_eq(
  $$select status, review_reason from public.orders where id = (select order_id from r where name = 'replaced')$$,
  $$values ('paid'::text, 'paid_after_replaced'::text)$$,
  'abandoned then paid is flagged');

-- unordered cart rows survive --------------------------------------------------------
select pg_temp.fill_cart();
select pg_temp.checkout('tabs');
insert into public.cart (user_id, item_id, item_type, quantity)
values ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000503', 'product', 1);
select pg_temp.confirm('tabs', 5450000, 'NGN');
select is(
  (select count(*) from public.cart
   where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and item_id = '00000000-0000-4000-8000-000000000503'),
  1::bigint, 'unordered cart rows survive');

-- splits use the checkout-time subaccount -------------------------------------------
select pg_temp.fill_cart();
select pg_temp.checkout('newbank');
update public.brand_payouts set subaccount_code = 'ACCT_changed' where brand_id = 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9';
select pg_temp.confirm('newbank', 5450000, 'NGN');
select is(
  (select subaccount_code from public.payment_splits
   where order_id = (select order_id from r where name = 'newbank') and brand_id = 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9'),
  'ACCT_adirehouse', 'splits use the checkout-time subaccount');

-- unknown reference and wrong caller ---------------------------------------------------
set local role service_role;
select is(
  public.confirm_order_payment('no-such-reference', 100, 'NGN', now()),
  'not_found', 'unknown reference');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"9733860e-d677-4d54-a9ff-eca68b281c86","role":"authenticated"}';
select throws_ok(
  $$select public.confirm_order_payment('x', 1, 'NGN', now())$$,
  '42501', null, 'customers cannot call confirm_order_payment');
select throws_ok(
  $$select public.create_admin_review_refund('00000000-0000-4000-8000-000000000000')$$,
  '42501', null, 'customers cannot call create_admin_review_refund');
reset role;

-- review refund for a duplicate order ------------------------------------------------------
-- The 'replaced' order took one of each; put stock where that left it.
update public.products set stock_quantity = 4
where id in ('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000502');

set local role service_role;
insert into r (name, order_id, result)
select 'review', (select order_id from r where name = 'replaced'),
       public.create_admin_review_refund((select order_id from r where name = 'replaced'))::text;
reset role;

select results_eq(
  $$select amount, reason, status from public.refunds where id = (select result::uuid from r where name = 'review')$$,
  $$values (54500::numeric, 'payment_review'::text, 'to_approve'::text)$$,
  'review refund is the full amount paid');
select is(
  (select count(*) from public.order_items
   where order_id = (select order_id from r where name = 'replaced') and status <> 'cancelled'),
  0::bigint, 'review refund cancels the duplicate order''s lines');
select is(pg_temp.stock('00000000-0000-4000-8000-000000000501'), 5, 'review refund puts PA''s stock back');
select is(pg_temp.stock('00000000-0000-4000-8000-000000000502'), 5, 'review refund puts PB''s stock back');
select is(
  (select reviewed_at is not null from public.orders where id = (select order_id from r where name = 'replaced')),
  true, 'review refund marks the order reviewed');

-- mark_order_reviewed ------------------------------------------------------------------------
set local role service_role;
select public.mark_order_reviewed((select order_id from r where name = 'short'));
reset role;
select is(
  (select reviewed_at is not null from public.orders where id = (select order_id from r where name = 'short')),
  true, 'mark_order_reviewed sets reviewed_at');

-- set_refund_status ---------------------------------------------------------------------------
set local role service_role;
select public.set_refund_status((select result::uuid from r where name = 'review'), 'processing',
  (select result from r where name = 'review'), '999553a0-c4f6-411d-9559-70be02639fae');
reset role;
select results_eq(
  $$select status, paystack_refund_id, approved_by, approved_at is not null
    from public.refunds where id = (select result::uuid from r where name = 'review')$$,
  $$select 'processing'::text, (select result from r where name = 'review'), '999553a0-c4f6-411d-9559-70be02639fae'::uuid, true$$,
  'set_refund_status to processing records the approval');

create temp table notes_before as
select count(*) as n from public.notifications where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86';
grant all on notes_before to public;

set local role service_role;
select public.set_refund_status((select result::uuid from r where name = 'review'), 'refunded');
select public.set_refund_status((select result::uuid from r where name = 'review'), 'refunded');
reset role;
select is(
  (select count(*) from public.notifications where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86')
    - (select n from notes_before),
  1::bigint, 'set_refund_status to refunded notifies the customer once');

set local role service_role;
select throws_ok(
  $$select public.set_refund_status((select result::uuid from r where name = 'review'), 'processing')$$,
  'P0001', 'INVALID_TRANSITION', 'a refunded refund cannot go back to processing');
reset role;

select * from finish();
rollback;
