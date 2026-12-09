-- Orders and order lines are written only by SECURITY DEFINER functions
-- (create_checkout_order, confirm_order_payment and the brand order
-- actions). Clients keep read access through the existing SELECT policies.
drop policy if exists "Customers can create their own orders" on public.orders;
drop policy if exists "Customers can add items to their own pending orders" on public.order_items;

revoke insert, update, delete on public.orders, public.order_items from anon, authenticated;

-- Payout details move off brands, which every visitor can read, into a table
-- only the owning brand and admins can read. Only server routes using the
-- service role write to it, after Paystack confirms the account.
create table public.brand_payouts (
  brand_id uuid primary key references public.brands (id) on delete cascade,
  bank_code text not null,
  bank_name text not null,
  account_number text not null,
  account_name text not null,
  subaccount_code text not null,
  commission_rate numeric(5,2) not null default 10.00
    check (commission_rate >= 0 and commission_rate < 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.brand_payouts enable row level security;

revoke all on public.brand_payouts from public, anon, authenticated;
grant select on public.brand_payouts to authenticated;
grant select, insert, update, delete on public.brand_payouts to service_role;

create policy "Payout details visible to owning brand or admin"
  on public.brand_payouts
  for select
  to authenticated
  using (
    (select auth.uid()) = brand_id
    or exists (select 1 from public.admins where id = (select auth.uid()))
  );

alter table public.brands
  drop column paystack_subaccount_code,
  drop column payout_bank_code,
  drop column payout_account_number,
  drop column payout_account_name,
  drop column payout_verified,
  drop column commission_rate,
  add column delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  add column payouts_ready boolean not null default false;

-- banner_image exists on the live database but was never captured in a
-- migration. This is a no-op there and brings local stacks in line.
alter table public.brands add column if not exists banner_image text;
