-- toggle_cart carries a product variant through to the cart, one row per
-- (customer, product, variant).
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

-- Fixtures, as the test owner, for Adire House (approved).
-- P1 has two variants, P2 has one, P3 has none.
insert into public.products (id, brand_id, category_id, name, slug, description, price, specifications, features, stock_quantity)
values
  ('00000000-0000-4000-8000-000000000301', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 1, 'Variant test P1', 'variant-test-p1', 'test', 10000, '{}', '{}', 5),
  ('00000000-0000-4000-8000-000000000302', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 1, 'Variant test P2', 'variant-test-p2', 'test', 10000, '{}', '{}', 5),
  ('00000000-0000-4000-8000-000000000303', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 1, 'Variant test P3', 'variant-test-p3', 'test', 10000, '{}', '{}', 5);

insert into public.product_variants (id, product_id, size, color, stock_quantity)
values
  ('00000000-0000-4000-8000-000000000311', '00000000-0000-4000-8000-000000000301', 'M', 'Black', 3),
  ('00000000-0000-4000-8000-000000000312', '00000000-0000-4000-8000-000000000301', 'L', 'Black', 3),
  ('00000000-0000-4000-8000-000000000321', '00000000-0000-4000-8000-000000000302', 'S', 'Red', 3);

-- Ada, a customer.
set local role authenticated;
set local request.jwt.claims = '{"sub":"9733860e-d677-4d54-a9ff-eca68b281c86","role":"authenticated"}';

select is(
  public.toggle_cart('00000000-0000-4000-8000-000000000301', 1, 'product', '00000000-0000-4000-8000-000000000311'),
  'added',
  'same variant twice toggles off: first call adds'
);

select is(
  public.toggle_cart('00000000-0000-4000-8000-000000000301', 1, 'product', '00000000-0000-4000-8000-000000000311'),
  'removed',
  'same variant twice toggles off: second call removes'
);

select public.toggle_cart('00000000-0000-4000-8000-000000000301', 1, 'product', '00000000-0000-4000-8000-000000000311');
select public.toggle_cart('00000000-0000-4000-8000-000000000301', 1, 'product', '00000000-0000-4000-8000-000000000312');

select is(
  (select count(*) from public.cart
   where user_id = '9733860e-d677-4d54-a9ff-eca68b281c86'
     and item_id = '00000000-0000-4000-8000-000000000301'),
  2::bigint,
  'two variants make two rows'
);

select throws_ok(
  $$select public.toggle_cart('00000000-0000-4000-8000-000000000301', 1, 'product', '00000000-0000-4000-8000-000000000321')$$,
  'P0001',
  'INVALID_VARIANT',
  'foreign variant rejected'
);

select throws_ok(
  $$select public.toggle_cart('00000000-0000-4000-8000-000000000302', 1, 'product', null)$$,
  'P0001',
  'VARIANT_REQUIRED',
  'variant required when product has variants'
);

select is(
  public.toggle_cart('00000000-0000-4000-8000-000000000303', 1, 'product', null),
  'added',
  'product without variants needs none'
);

reset role;

select throws_ok(
  $$insert into public.cart (user_id, item_id, item_type, quantity, variant_id)
    values ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000301', 'product', 1, '00000000-0000-4000-8000-000000000311')$$,
  '23505',
  null,
  'duplicate pair blocked by index'
);

select throws_ok(
  $$insert into public.cart (user_id, item_id, item_type, quantity, variant_id)
    values ('9733860e-d677-4d54-a9ff-eca68b281c86', '00000000-0000-4000-8000-000000000303', 'product', 1, null)$$,
  '23505',
  null,
  'duplicate pair with no variant blocked by index'
);

select * from finish();
rollback;
