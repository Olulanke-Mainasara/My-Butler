-- The cart holds one row per (customer, item, variant). toggle_cart takes an
-- optional variant, checks it belongs to the product, and requires one when
-- the product has variants.
drop function public.toggle_cart(uuid, integer, text);

create function public.toggle_cart(
  _item_id uuid,
  _quantity integer,
  _item_type text,
  _variant_id uuid default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _uid uuid := (select auth.uid());
begin
  if _uid is null then
    raise exception 'NOT_ALLOWED';
  end if;

  if _item_type = 'product' then
    if _variant_id is not null then
      if not exists (
        select 1 from public.product_variants
        where id = _variant_id and product_id = _item_id
      ) then
        raise exception 'INVALID_VARIANT';
      end if;
    elsif exists (
      select 1 from public.product_variants where product_id = _item_id
    ) then
      raise exception 'VARIANT_REQUIRED';
    end if;
  elsif _variant_id is not null then
    raise exception 'INVALID_VARIANT';
  end if;

  delete from public.cart
  where user_id = _uid
    and item_id = _item_id
    and variant_id is not distinct from _variant_id;

  if found then
    return 'removed';
  end if;

  insert into public.cart (user_id, item_id, item_type, quantity, variant_id)
  values (_uid, _item_id, _item_type, _quantity, _variant_id);

  return 'added';
end;
$$;

revoke execute on function public.toggle_cart(uuid, integer, text, uuid) from public, anon;
grant execute on function public.toggle_cart(uuid, integer, text, uuid) to authenticated;

create unique index cart_user_item_variant_key
  on public.cart (user_id, item_id, variant_id) nulls not distinct;

-- Deleting a variant shouldn't be blocked by carts or order history. Order
-- lines keep their variant_label snapshot.
alter table public.cart
  drop constraint cart_variant_id_fkey,
  add constraint cart_variant_id_fkey
    foreign key (variant_id) references public.product_variants (id) on delete cascade;

alter table public.order_items
  drop constraint order_items_variant_id_fkey,
  add constraint order_items_variant_id_fkey
    foreign key (variant_id) references public.product_variants (id) on delete set null;
