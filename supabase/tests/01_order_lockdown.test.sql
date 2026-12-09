-- Orders can only be written by database functions, and payout details are
-- readable only by the owning brand or an admin.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- Fixture, as the test owner: a pending order for Ada to try adding lines to.
insert into public.orders (id, customer_id, total_amount, status)
values ('00000000-0000-4000-8000-000000000101', '9733860e-d677-4d54-a9ff-eca68b281c86', 1, 'pending');

-- Ada, a customer.
set local role authenticated;
set local request.jwt.claims = '{"sub":"9733860e-d677-4d54-a9ff-eca68b281c86","role":"authenticated"}';

select throws_ok(
  $$insert into public.orders (customer_id, total_amount) values ('9733860e-d677-4d54-a9ff-eca68b281c86', 1)$$,
  '42501',
  null,
  'authenticated cannot insert orders'
);

select throws_ok(
  $$insert into public.order_items (order_id, product_id, brand_id, product_name, unit_price, quantity)
    values ('00000000-0000-4000-8000-000000000101', '3ac61227-170e-4331-addc-0550f89f4b3c',
            'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Indigo Adire Wrapper', 1, 1)$$,
  '42501',
  null,
  'authenticated cannot insert order_items'
);

select is(
  (select count(*) from public.brand_payouts),
  0::bigint,
  'customer sees no payout rows'
);

-- Anonymous visitors have no grant on the table at all.
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select throws_ok(
  $$select count(*) from public.brand_payouts$$,
  '42501',
  null,
  'anon cannot read payout rows'
);

-- Adire House, an approved brand with payouts set up in the seed.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"bfa329ee-bce2-4e3f-a4c7-810674e1ace9","role":"authenticated"}';

select results_eq(
  'select brand_id from public.brand_payouts',
  $$values ('bfa329ee-bce2-4e3f-a4c7-810674e1ace9'::uuid)$$,
  'brand sees only its own payout row'
);

select throws_ok(
  $$update public.brand_payouts set account_number = '0000000000'$$,
  '42501',
  null,
  'brand cannot write payout rows'
);

-- Ankara & Co, a pending brand, tries to mark itself ready for payouts.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"661b88b3-51bd-41fc-b737-0e453672ef84","role":"authenticated"}';

update public.brands set payouts_ready = true where id = '661b88b3-51bd-41fc-b737-0e453672ef84';

select is(
  (select payouts_ready from public.brands where id = '661b88b3-51bd-41fc-b737-0e453672ef84'),
  false,
  'brand cannot flip payouts_ready'
);

reset role;

select hasnt_column('public', 'brands', c, 'brands has no ' || c)
from unnest(array[
  'paystack_subaccount_code', 'payout_bank_code', 'payout_account_number',
  'payout_account_name', 'payout_verified', 'commission_rate'
]) as c;

select has_column('public', 'brands', 'delivery_fee', 'brands has delivery_fee');
select has_column('public', 'brands', 'payouts_ready', 'brands has payouts_ready');

select * from finish();
rollback;
