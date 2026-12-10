-- create_checkout_order prices the cart on the server, checks it, and saves
-- a pending order, its lines and the Paystack split plan in one go.
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

-- Fixtures, as the test owner.
-- Brand A = Adire House, brand B = Aso-Oke Atelier (both approved, with payouts).
update public.brands set delivery_fee = 3000 where id = 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9';
update public.brands set delivery_fee = 1500 where id = '1a26ae0d-027e-407d-86c1-2bf654a5ea10';
update public.brand_payouts set commission_rate = 10
where brand_id in ('bfa329ee-bce2-4e3f-a4c7-810674e1ace9', '1a26ae0d-027e-407d-86c1-2bf654a5ea10');

insert into public.products (id, brand_id, category_id, name, slug, description, price, specifications, features, stock_quantity)
values
  ('00000000-0000-4000-8000-000000000401', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 1, 'Checkout test PA', 'checkout-test-pa', 'test', 30000, '{}', '{}', 5),
  ('00000000-0000-4000-8000-000000000402', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 1, 'Checkout test PB', 'checkout-test-pb', 'test', 20000, '{}', '{}', 5),
  ('00000000-0000-4000-8000-000000000403', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 1, 'Checkout test PB2', 'checkout-test-pb2', 'test', 5000, '{}', '{}', 5);

delete from public.cart where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86';
insert into public.cart (user_id, item_id, item_type, quantity)
values
  ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000401', 'product', 1),
  ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000402', 'product', 1);

-- Results of each call, readable by every role used below.
create temp table r (name text primary key, payload jsonb);
grant all on r to public;

-- worked example ------------------------------------------------------------
set local role service_role;
insert into r select 'worked', public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{"fullName":"Ada Balogun"}');
reset role;

select is((select (payload->>'total_kobo')::bigint from r where name = 'worked'), 5450000::bigint, 'worked example: total_kobo');
select is(
  (select (s->>'share')::bigint from r, jsonb_array_elements(payload->'split'->'subaccounts') s
   where name = 'worked' and s->>'subaccount' = 'ACCT_adirehouse'),
  3000000::bigint, 'worked example: brand A share');
select is(
  (select (s->>'share')::bigint from r, jsonb_array_elements(payload->'split'->'subaccounts') s
   where name = 'worked' and s->>'subaccount' = 'ACCT_asookeatelier'),
  1950000::bigint, 'worked example: brand B share');
select is(
  (select o.status from public.orders o join r on o.id = (r.payload->>'order_id')::uuid where r.name = 'worked'),
  'pending', 'worked example: order is pending');
select is(
  (select o.total_amount from public.orders o join r on o.id = (r.payload->>'order_id')::uuid where r.name = 'worked'),
  54500::numeric, 'worked example: total_amount in naira');
select is(
  (select count(*) from public.order_items i join r on i.order_id = (r.payload->>'order_id')::uuid where r.name = 'worked'),
  2::bigint, 'worked example: two order lines');
select is(
  (select o.delivery_by_brand from public.orders o join r on o.id = (r.payload->>'order_id')::uuid where r.name = 'worked'),
  '{"bfa329ee-bce2-4e3f-a4c7-810674e1ace9": 3000, "1a26ae0d-027e-407d-86c1-2bf654a5ea10": 1500}'::jsonb,
  'worked example: delivery_by_brand');
select ok(
  (select o.paystack_reference = o.id::text and r.payload->>'reference' = o.id::text
   from public.orders o join r on o.id = (r.payload->>'order_id')::uuid where r.name = 'worked'),
  'worked example: paystack_reference is the order id');

-- free shipping -------------------------------------------------------------
update public.products set free_shipping = true where id = '00000000-0000-4000-8000-000000000402';

set local role service_role;
insert into r select 'free', public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}');
reset role;

select is(
  (select (b->>'delivery_kobo')::bigint
   from r, public.order_split_plans sp, jsonb_array_elements(sp.plan) b
   where r.name = 'free' and sp.order_id = (r.payload->>'order_id')::uuid
     and b->>'brand_id' = '1a26ae0d-027e-407d-86c1-2bf654a5ea10'),
  0::bigint, 'free shipping waives a brand''s fee when all its lines are free');
select is((select (payload->>'total_kobo')::bigint from r where name = 'free'), 5300000::bigint, 'free shipping: total without B''s delivery');

-- Two checkouts in a row (or in two tabs): the earlier unpaid one is retired,
-- so a late payment on it is flagged for review instead of passing as normal.
select is(
  (select o.status from public.orders o join r on o.id = (r.payload->>'order_id')::uuid where r.name = 'worked'),
  'abandoned', 'a new checkout abandons the customer''s earlier unpaid checkout');

insert into public.cart (user_id, item_id, item_type, quantity)
values ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000403', 'product', 1);

set local role service_role;
insert into r select 'nonfree', public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}');
reset role;

select is(
  (select (b->>'delivery_kobo')::bigint
   from r, public.order_split_plans sp, jsonb_array_elements(sp.plan) b
   where r.name = 'nonfree' and sp.order_id = (r.payload->>'order_id')::uuid
     and b->>'brand_id' = '1a26ae0d-027e-407d-86c1-2bf654a5ea10'),
  150000::bigint, 'one non-free line keeps the fee');

delete from public.cart where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and item_id = '00000000-0000-4000-8000-000000000403';
update public.products set free_shipping = false where id = '00000000-0000-4000-8000-000000000402';

-- variant price and label ---------------------------------------------------
insert into public.product_variants (id, product_id, size, color, stock_quantity, price_override)
values ('00000000-0000-4000-8000-000000000411', '00000000-0000-4000-8000-000000000401', 'M', 'Black', 5, 25000);
update public.cart set variant_id = '00000000-0000-4000-8000-000000000411'
where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and item_id = '00000000-0000-4000-8000-000000000401';

set local role service_role;
insert into r select 'variant', public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}');
reset role;

select is(
  (select i.unit_price from public.order_items i join r on i.order_id = (r.payload->>'order_id')::uuid
   where r.name = 'variant' and i.product_id = '00000000-0000-4000-8000-000000000401'),
  25000::numeric, 'variant override price');
select is(
  (select i.variant_label from public.order_items i join r on i.order_id = (r.payload->>'order_id')::uuid
   where r.name = 'variant' and i.product_id = '00000000-0000-4000-8000-000000000401'),
  'M / Black', 'variant label');

-- Deleting the variant removes its cart row; put PA back without one.
delete from public.product_variants where id = '00000000-0000-4000-8000-000000000411';
insert into public.cart (user_id, item_id, item_type, quantity)
values ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000401', 'product', 1);

-- refusals ------------------------------------------------------------------
update public.products set stock_quantity = 2 where id = '00000000-0000-4000-8000-000000000401';
update public.cart set quantity = 3
where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and item_id = '00000000-0000-4000-8000-000000000401';
create temp table before_count as select count(*) as n from public.orders;
grant all on before_count to public;

set local role service_role;
select throws_ok(
  $$select public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}')$$,
  'P0001', 'OUT_OF_STOCK:Checkout test PA:2', 'out of stock reports available count');
reset role;
select is((select count(*) from public.orders), (select n from before_count), 'out of stock saves no order');

update public.products set stock_quantity = 5 where id = '00000000-0000-4000-8000-000000000401';
update public.cart set quantity = 1
where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and item_id = '00000000-0000-4000-8000-000000000401';

update public.brands set payouts_ready = false where id = '1a26ae0d-027e-407d-86c1-2bf654a5ea10';
set local role service_role;
select throws_ok(
  $$select public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}')$$,
  'P0001', 'NOT_TAKING_ORDERS:Aso-Oke Atelier', 'brand without payouts refused');
reset role;
update public.brands set payouts_ready = true where id = '1a26ae0d-027e-407d-86c1-2bf654a5ea10';

-- Odd kobo: N1,999.995 x 3 at 8.56% ----------------------------------------
delete from public.cart where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86';
update public.products set price = 1999.995 where id = '00000000-0000-4000-8000-000000000401';
update public.brand_payouts set commission_rate = 8.56 where brand_id = 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9';
insert into public.cart (user_id, item_id, item_type, quantity)
values ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000401', 'product', 3);

set local role service_role;
insert into r select 'odd', public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}');
reset role;

select is(
  (select (r.payload->>'total_kobo')::bigint from r where r.name = 'odd'),
  (select sum((b->>'share_kobo')::bigint + (b->>'commission_kobo')::bigint)::bigint
   from r, public.order_split_plans sp, jsonb_array_elements(sp.plan) b
   where r.name = 'odd' and sp.order_id = (r.payload->>'order_id')::uuid),
  'total equals shares plus commission');

-- Drape's commission below Paystack's fee: N1,500 item, N3,000 delivery -----
update public.products set price = 1500 where id = '00000000-0000-4000-8000-000000000401';
update public.brand_payouts set commission_rate = 10 where brand_id = 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9';
update public.cart set quantity = 1
where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and item_id = '00000000-0000-4000-8000-000000000401';

set local role service_role;
select throws_ok(
  $$select public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}')$$,
  'P0001', 'ORDER_TOO_SMALL', 'order whose commission is below Paystack''s fee refused');

delete from public.cart where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86';
select throws_ok(
  $$select public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}')$$,
  'P0001', 'EMPTY_CART', 'empty cart refused');
reset role;

-- Customers can't call the service functions ---------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"9733860e-d677-4d54-a9ff-eca68b281c86","role":"authenticated"}';
select throws_ok(
  $$select public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}')$$,
  '42501', null, 'customers cannot call it');
select throws_ok(
  $$select count(*) from public.order_split_plans$$,
  '42501', null, 'customer cannot read split plans');
reset role;

-- A checkout held for review is left alone by a newer checkout.
update public.orders set status = 'pending', review_reason = 'amount_mismatch'
where id = (select (payload->>'order_id')::uuid from r where name = 'odd');
insert into public.cart (user_id, item_id, item_type, quantity)
values ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000402', 'product', 1);
set local role service_role;
insert into r select 'after_review', public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}');
reset role;
select is(
  (select o.status from public.orders o join r on o.id = (r.payload->>'order_id')::uuid where r.name = 'odd'),
  'pending', 'a new checkout leaves a checkout held for review alone');

-- abandon_order -------------------------------------------------------------
-- Put three orders in the states abandon_order must tell apart (newer
-- checkouts above have already retired them).
update public.orders set status = 'pending', review_reason = null
where id = (select (payload->>'order_id')::uuid from r where name = 'worked');
update public.orders set status = 'paid'
where id = (select (payload->>'order_id')::uuid from r where name = 'free');
update public.orders set status = 'pending', review_reason = 'amount_mismatch'
where id = (select (payload->>'order_id')::uuid from r where name = 'nonfree');

set local role service_role;
select public.abandon_order((payload->>'order_id')::uuid) from r where name in ('worked', 'free', 'nonfree');
reset role;

select is(
  (select o.status from public.orders o join r on o.id = (r.payload->>'order_id')::uuid where r.name = 'worked'),
  'abandoned', 'abandon_order abandons a clean pending order');
select is(
  (select o.status from public.orders o join r on o.id = (r.payload->>'order_id')::uuid where r.name = 'free'),
  'paid', 'abandon_order leaves a paid order alone');
select is(
  (select o.status from public.orders o join r on o.id = (r.payload->>'order_id')::uuid where r.name = 'nonfree'),
  'pending', 'abandon_order leaves an order under review alone');

select * from finish();
rollback;
