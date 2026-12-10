-- Brands move their own order lines through shipped and delivered, cancel
-- lines they can't fulfil (creating a refund), and set their delivery fee.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

-- Fixtures, as the test owner: brand A = Adire House, brand B = Aso-Oke
-- Atelier, both at 10%, delivery 3000 and 1500.
update public.brands set delivery_fee = 3000 where id = 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9';
update public.brands set delivery_fee = 1500 where id = '1a26ae0d-027e-407d-86c1-2bf654a5ea10';
update public.brand_payouts set commission_rate = 10
where brand_id in ('bfa329ee-bce2-4e3f-a4c7-810674e1ace9', '1a26ae0d-027e-407d-86c1-2bf654a5ea10');

insert into public.products (id, brand_id, category_id, name, slug, description, price, specifications, features, stock_quantity)
values
  ('00000000-0000-4000-8000-000000000601', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 1, 'Actions test PA', 'actions-test-pa', 'test', 30000, '{}', '{}', 9),
  ('00000000-0000-4000-8000-000000000602', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 1, 'Actions test PB', 'actions-test-pb', 'test', 20000, '{}', '{}', 9),
  ('00000000-0000-4000-8000-000000000603', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 1, 'Actions test PB2', 'actions-test-pb2', 'test', 5000, '{}', '{}', 9);

delete from public.notifications where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86';

create temp table r (name text primary key, id uuid);
grant all on r to public;

-- Checks out Ada's cart (the given products, one each) as the service role,
-- and pays for it when _pay is true.
create function pg_temp.order_of(_name text, _products uuid[], _pay boolean) returns void language plpgsql as $$
declare _payload jsonb;
begin
  delete from public.cart where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86';
  insert into public.cart (user_id, item_id, item_type, quantity)
  select '9733860e-d677-4d54-a9ff-eca68b281c86', p, 'product', 1 from unnest(_products) p;
  set local role service_role;
  _payload := public.create_checkout_order('9733860e-d677-4d54-a9ff-eca68b281c86', '{}');
  if _pay then
    perform public.confirm_order_payment(_payload->>'reference', (_payload->>'total_kobo')::bigint, 'NGN', now());
  end if;
  reset role;
  insert into r values (_name, (_payload->>'order_id')::uuid);
end;
$$;

-- The id of a line in a named order. Security definer so every role gets the
-- real id, whatever RLS would show it.
create function pg_temp.line(_name text, _product uuid) returns uuid language sql security definer as $$
  select i.id from public.order_items i join r on r.id = i.order_id
  where r.name = _name and i.product_id = _product
$$;
grant execute on function pg_temp.line(text, uuid) to public;

select pg_temp.order_of('one', array['00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000603']::uuid[], true);
select pg_temp.order_of('two', array['00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000602']::uuid[], true);
select pg_temp.order_of('unpaid', array['00000000-0000-4000-8000-000000000601']::uuid[], false);

-- Brand A ------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"bfa329ee-bce2-4e3f-a4c7-810674e1ace9","role":"authenticated"}';

select public.update_order_item_status(pg_temp.line('one', '00000000-0000-4000-8000-000000000601'), 'shipped');
select is(
  (select status from public.order_items where id = pg_temp.line('one', '00000000-0000-4000-8000-000000000601')),
  'shipped', 'brand ships its line');

select public.update_order_item_status(pg_temp.line('one', '00000000-0000-4000-8000-000000000601'), 'delivered');
select is(
  (select status from public.order_items where id = pg_temp.line('one', '00000000-0000-4000-8000-000000000601')),
  'delivered', 'brand then delivers it');

select throws_ok(
  $$select public.update_order_item_status(pg_temp.line('one', '00000000-0000-4000-8000-000000000601'), 'shipped')$$,
  'P0001', 'INVALID_TRANSITION', 'no going back from delivered to shipped');
select throws_ok(
  $$select public.update_order_item_status(pg_temp.line('two', '00000000-0000-4000-8000-000000000601'), 'delivered')$$,
  'P0001', 'INVALID_TRANSITION', 'no skipping from pending to delivered');
select throws_ok(
  $$select public.update_order_item_status(pg_temp.line('unpaid', '00000000-0000-4000-8000-000000000601'), 'shipped')$$,
  'P0001', 'NOT_ALLOWED', 'cannot ship an unpaid order');
select throws_ok(
  $$select public.cancel_order_items(array[pg_temp.line('one', '00000000-0000-4000-8000-000000000601')])$$,
  'P0001', 'ALREADY_SHIPPED', 'shipped lines cannot be cancelled');

insert into r select 'refund_a', public.cancel_order_items(array[pg_temp.line('two', '00000000-0000-4000-8000-000000000601')]);

select throws_ok(
  $$select public.set_brand_delivery_fee(-1)$$,
  'P0001', 'INVALID_FEE', 'a negative delivery fee is refused');
select public.set_brand_delivery_fee(2000);
reset role;

select is(
  (select delivery_fee from public.brands where id = 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9'),
  2000::numeric, 'brand sets its delivery fee');
select is(
  (select count(*) from public.notifications
   where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and type = 'item_shipped'),
  1::bigint, 'shipping notifies the customer');

-- Brand B ------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"1a26ae0d-027e-407d-86c1-2bf654a5ea10","role":"authenticated"}';

select throws_ok(
  $$select public.update_order_item_status(pg_temp.line('two', '00000000-0000-4000-8000-000000000601'), 'shipped')$$,
  'P0001', 'NOT_ALLOWED', 'other brand cannot touch the line');

insert into r select 'refund_b1', public.cancel_order_items(array[pg_temp.line('one', '00000000-0000-4000-8000-000000000602')]);
insert into r select 'refund_b2', public.cancel_order_items(array[pg_temp.line('one', '00000000-0000-4000-8000-000000000603')]);

select throws_ok(
  $$select public.cancel_order_items(array[pg_temp.line('one', '00000000-0000-4000-8000-000000000602'), pg_temp.line('two', '00000000-0000-4000-8000-000000000602')])$$,
  'P0001', 'MIXED_ORDERS', 'lines from two orders refused');

select is(
  (select count(*) from public.refunds where id = (select id from r where name = 'refund_a')),
  0::bigint, 'another brand cannot read the refund');
reset role;

select results_eq(
  $$select amount, includes_delivery, reason, status from public.refunds where id = (select id from r where name = 'refund_b1')$$,
  $$values (20000::numeric, false, 'brand_cancelled'::text, 'to_approve'::text)$$,
  'cancelling one of two lines keeps delivery');
select results_eq(
  $$select amount, includes_delivery, brand_share_amount from public.refunds where id = (select id from r where name = 'refund_b2')$$,
  $$values (6500::numeric, true, 6000::numeric)$$,
  'cancelling the last line refunds delivery');
select is(
  (select count(*) from public.notifications
   where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86' and type = 'item_cancelled'),
  3::bigint, 'each cancellation notifies the customer');

-- Ada, the customer ---------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"9733860e-d677-4d54-a9ff-eca68b281c86","role":"authenticated"}';

select is(
  (select count(*) from public.refunds where id = (select id from r where name = 'refund_a')),
  1::bigint, 'customer reads their own refund');
select throws_ok(
  $$select public.set_brand_delivery_fee(1000)$$,
  'P0001', 'NOT_ALLOWED', 'a customer cannot set a delivery fee');
select throws_ok(
  $$select public.cancel_order_items(array[pg_temp.line('two', '00000000-0000-4000-8000-000000000602')])$$,
  'P0001', 'NOT_ALLOWED', 'a customer cannot cancel lines');
reset role;

select * from finish();
rollback;
