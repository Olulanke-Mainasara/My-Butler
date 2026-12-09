-- Brands fulfil order lines, so they need to read the paid orders those
-- lines belong to: the delivery address and their delivery fee. The order_items
-- policy already reads orders, so this policy can't read order_items
-- directly (the two policies would recurse); a security definer helper,
-- which isn't subject to RLS, does that check instead.
create function public.sells_into_order(_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.order_items
    where order_id = _order_id and brand_id = (select auth.uid())
  );
$$;

revoke execute on function public.sells_into_order(uuid) from public, anon;
grant execute on function public.sells_into_order(uuid) to authenticated;

-- Paid orders only: a checkout that was never paid isn't the brand's to
-- fulfil, and its address and phone stay with the customer.
create policy "Brands can view paid orders they have lines in"
  on public.orders
  for select
  to authenticated
  using (status = 'paid' and (select public.sells_into_order(id)));
