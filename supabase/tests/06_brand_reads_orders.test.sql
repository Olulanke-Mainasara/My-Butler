-- A brand can read the orders it has lines in (it needs the delivery
-- address), and no others.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into public.products (id, brand_id, category_id, name, slug, description, price, specifications, features, stock_quantity)
values ('00000000-0000-4000-8000-000000000701', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 1, 'Read test PA', 'read-test-pa', 'test', 30000, '{}', '{}', 5);

insert into public.orders (id, customer_id, status, total_amount, shipping_address)
values ('00000000-0000-4000-8000-000000000702', '9733860e-d677-4d54-a9ff-eca68b281c86', 'paid', 33000,
        '{"fullName":"Ada Balogun","street":"12 Allen Avenue","city":"Ikeja","state":"Lagos"}');

insert into public.order_items (order_id, product_id, brand_id, product_name, unit_price, quantity)
values ('00000000-0000-4000-8000-000000000702', '00000000-0000-4000-8000-000000000701',
        'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Read test PA', 30000, 1);

-- Checkouts that were never paid: the customer's address isn't the brand's
-- business until the order is paid.
insert into public.orders (id, customer_id, status, total_amount, shipping_address)
values
  ('00000000-0000-4000-8000-000000000703', '9733860e-d677-4d54-a9ff-eca68b281c86', 'pending', 33000, '{"street":"pending street"}'),
  ('00000000-0000-4000-8000-000000000704', '9733860e-d677-4d54-a9ff-eca68b281c86', 'abandoned', 33000, '{"street":"abandoned street"}');
insert into public.order_items (order_id, product_id, brand_id, product_name, unit_price, quantity)
values
  ('00000000-0000-4000-8000-000000000703', '00000000-0000-4000-8000-000000000701', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Read test PA', 30000, 1),
  ('00000000-0000-4000-8000-000000000704', '00000000-0000-4000-8000-000000000701', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Read test PA', 30000, 1);

-- Adire House sells into the order.
set local role authenticated;
set local request.jwt.claims = '{"sub":"bfa329ee-bce2-4e3f-a4c7-810674e1ace9","role":"authenticated"}';

select is(
  (select shipping_address->>'street' from public.orders where id = '00000000-0000-4000-8000-000000000702'),
  '12 Allen Avenue', 'a brand reads an order it has lines in');
select is(
  (select count(*) from public.order_items i join public.orders o on o.id = i.order_id
   where o.id = '00000000-0000-4000-8000-000000000702'),
  1::bigint, 'a brand can join its lines to their order');
select is(
  (select count(*) from public.orders where id = '00000000-0000-4000-8000-000000000703'),
  0::bigint, 'a brand cannot read a pending order it has lines in');
select is(
  (select count(*) from public.orders where id = '00000000-0000-4000-8000-000000000704'),
  0::bigint, 'a brand cannot read an abandoned order it has lines in');

-- Aso-Oke Atelier has nothing in it.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"1a26ae0d-027e-407d-86c1-2bf654a5ea10","role":"authenticated"}';

select is(
  (select count(*) from public.orders where id = '00000000-0000-4000-8000-000000000702'),
  0::bigint, 'another brand cannot read the order');

-- The customer still reads it, and anonymous visitors can't use the helper.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"9733860e-d677-4d54-a9ff-eca68b281c86","role":"authenticated"}';

select is(
  (select count(*) from public.orders where id = '00000000-0000-4000-8000-000000000702'),
  1::bigint, 'the customer still reads their order');

reset role;
set local role anon;
select throws_ok(
  $$select public.sells_into_order('00000000-0000-4000-8000-000000000702')$$,
  '42501', null, 'anon cannot call the helper');

select * from finish();
rollback;
