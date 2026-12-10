-- claim_refund_attempt gives each Paystack refund attempt one reference,
-- stored before Paystack is called, so repeating an approval (double click,
-- two admins, a retry after a failed save) can't refund twice.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into public.orders (id, customer_id, status, total_amount, amount_paid)
values ('00000000-0000-4000-8000-000000000801', '9733860e-d677-4d54-a9ff-eca68b281c86', 'paid', 50000, 50000);

insert into public.refunds (id, order_id, brand_id, amount, reason)
values ('00000000-0000-4000-8000-000000000802', '00000000-0000-4000-8000-000000000801',
        'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 20000, 'brand_cancelled');

set local role service_role;

select is(
  public.claim_refund_attempt('00000000-0000-4000-8000-000000000802'),
  '00000000-0000-4000-8000-000000000802',
  'a first approval uses the refund id as the reference');
select is(
  (select paystack_refund_id from public.refunds where id = '00000000-0000-4000-8000-000000000802'),
  '00000000-0000-4000-8000-000000000802',
  'the reference is stored before Paystack is called, so an early webhook matches');
select is(
  public.claim_refund_attempt('00000000-0000-4000-8000-000000000802'),
  '00000000-0000-4000-8000-000000000802',
  'approving again reuses the same reference');

-- Paystack took it, then failed it.
select public.set_refund_status('00000000-0000-4000-8000-000000000802', 'processing');
select public.set_refund_status('00000000-0000-4000-8000-000000000802', 'failed');

select is(
  public.claim_refund_attempt('00000000-0000-4000-8000-000000000802'),
  '00000000-0000-4000-8000-000000000802-1',
  'retrying a failed refund uses a new reference');
select is(
  (select status from public.refunds where id = '00000000-0000-4000-8000-000000000802'),
  'to_approve',
  'a claimed retry waits for Paystack again');
select is(
  public.claim_refund_attempt('00000000-0000-4000-8000-000000000802'),
  '00000000-0000-4000-8000-000000000802-1',
  'retrying twice reuses the retry''s reference');

select public.set_refund_status('00000000-0000-4000-8000-000000000802', 'processing');
select throws_ok(
  $$select public.claim_refund_attempt('00000000-0000-4000-8000-000000000802')$$,
  'P0001', 'NOT_ALLOWED', 'a refund already with Paystack cannot be claimed');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"9733860e-d677-4d54-a9ff-eca68b281c86","role":"authenticated"}';
select throws_ok(
  $$select public.claim_refund_attempt('00000000-0000-4000-8000-000000000802')$$,
  '42501', null, 'customers cannot call claim_refund_attempt');

select * from finish();
rollback;
