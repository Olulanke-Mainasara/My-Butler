-- Resolves the Supabase database advisor findings (2026-12-08).
-- Security: GraphQL schema exposure (0026/0027) and SECURITY DEFINER
-- functions callable through the API (0028/0029).
-- Performance: per-row auth.uid() in RLS (0003), unindexed foreign keys
-- (0001) and duplicate unique indexes on id (0009).

------------------------------------------------------------------------------
-- 1. GraphQL: the app only uses the REST API, so turn the endpoint off.
------------------------------------------------------------------------------
drop extension if exists pg_graphql;

------------------------------------------------------------------------------
-- 2. SECURITY DEFINER functions
------------------------------------------------------------------------------

-- Trigger functions never need to be called through the API; triggers fire
-- regardless of EXECUTE grants.
revoke execute on function public.customers_insert_notify() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.prevent_admin_signup_overlap() from public, anon, authenticated;
revoke execute on function public.update_product_rating_stats() from public, anon, authenticated;

-- The cart and bookmark toggles only touch the caller's own rows, which RLS
-- already allows, so they can run with the caller's rights. Bookmarks were
-- missing a delete policy (the toggle relied on bypassing RLS to remove).
create policy "Users can delete their own bookmarks"
  on public.bookmarks for delete to authenticated
  using ((select auth.uid()) = user_id);

alter function public.toggle_cart(uuid, integer, text) security invoker;
alter function public.toggle_bookmark(uuid, text) security invoker;
revoke execute on function public.toggle_cart(uuid, integer, text) from public, anon;
revoke execute on function public.toggle_bookmark(uuid, text) from public, anon;
grant execute on function public.toggle_cart(uuid, integer, text) to authenticated;
grant execute on function public.toggle_bookmark(uuid, text) to authenticated;

-- These three genuinely need elevated rights: the profile updates write
-- display_name to auth.users, and the brand status change writes a
-- notification for another account. Their privileged bodies move to a
-- schema the API doesn't expose; thin SECURITY INVOKER wrappers keep the same
-- RPC names and arguments for the app. Each private function still checks
-- auth.uid() (ownership or admin) before doing anything.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

alter function public.update_brand_details(uuid, text, text, text, text, text, text, text) set schema private;
alter function public.update_customer_details(uuid, text, text, text, text) set schema private;
alter function public.update_brand_status(uuid, text) set schema private;

revoke execute on function private.update_brand_details(uuid, text, text, text, text, text, text, text) from public, anon;
revoke execute on function private.update_customer_details(uuid, text, text, text, text) from public, anon;
revoke execute on function private.update_brand_status(uuid, text) from public, anon;
grant execute on function private.update_brand_details(uuid, text, text, text, text, text, text, text) to authenticated;
grant execute on function private.update_customer_details(uuid, text, text, text, text) to authenticated;
grant execute on function private.update_brand_status(uuid, text) to authenticated;

create function public.update_brand_details(
  _supabase_user_id uuid, _name text, _email text, _location text,
  _description text, _url text, _profile_picture text, _contact text
) returns void
language sql security invoker set search_path = ''
as $$
  select private.update_brand_details(
    _supabase_user_id, _name, _email, _location,
    _description, _url, _profile_picture, _contact
  );
$$;

create function public.update_customer_details(
  _supabase_user_id uuid, _display_name text, _profile_picture text,
  _email text, _location text
) returns void
language sql security invoker set search_path = ''
as $$
  select private.update_customer_details(
    _supabase_user_id, _display_name, _profile_picture, _email, _location
  );
$$;

create function public.update_brand_status(_brand_id uuid, _status text)
returns void
language sql security invoker set search_path = ''
as $$
  select private.update_brand_status(_brand_id, _status);
$$;

revoke execute on function public.update_brand_details(uuid, text, text, text, text, text, text, text) from public, anon;
revoke execute on function public.update_customer_details(uuid, text, text, text, text) from public, anon;
revoke execute on function public.update_brand_status(uuid, text) from public, anon;
grant execute on function public.update_brand_details(uuid, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.update_customer_details(uuid, text, text, text, text) to authenticated;
grant execute on function public.update_brand_status(uuid, text) to authenticated;

------------------------------------------------------------------------------
-- 3. RLS: evaluate auth.uid() once per query instead of once per row.
------------------------------------------------------------------------------
alter policy "Users can view their own notifications" on public.notifications using (((select auth.uid()) = user_id));
alter policy "Users can insert their own camera pictures" on public.camera_pictures with check (((select auth.uid()) = user_id));
alter policy "Users can insert their own bookmarks" on public.bookmarks with check (((select auth.uid()) = user_id));
alter policy "Users can view their own cart" on public.cart using (((select auth.uid()) = user_id));
alter policy "Users can view their own chats" on public.chats using (((select auth.uid()) = user_id));
alter policy "Users can update their own chats" on public.chats using (((select auth.uid()) = user_id)) with check (((select auth.uid()) = user_id));
alter policy "Users can insert into their own cart" on public.cart with check (((select auth.uid()) = user_id));
alter policy "Users can insert their own chats" on public.chats with check (((select auth.uid()) = user_id));
alter policy "Brands can insert their own collections" on public.collections with check (((select auth.uid()) = brand_id));
alter policy "Brands can insert their own events" on public.events with check (((select auth.uid()) = brand_id));
alter policy "Brands can insert their own articles" on public.news with check (((select auth.uid()) = brand_id));
alter policy "Brands can insert their own products" on public.products with check (((select auth.uid()) = brand_id));
alter policy "Users can insert their own reviews" on public.reviews with check (((select auth.uid()) = user_id));
alter policy "Brands can update their own products" on public.products using (((select auth.uid()) = brand_id)) with check (((select auth.uid()) = brand_id));
alter policy "Brands can delete their own products" on public.products using (((select auth.uid()) = brand_id));
alter policy "Brands can update their own collections" on public.collections using (((select auth.uid()) = brand_id)) with check (((select auth.uid()) = brand_id));
alter policy "Brands can delete their own collections" on public.collections using (((select auth.uid()) = brand_id));
alter policy "Brands can update their own events" on public.events using (((select auth.uid()) = brand_id)) with check (((select auth.uid()) = brand_id));
alter policy "Brands can delete their own events" on public.events using (((select auth.uid()) = brand_id));
alter policy "Brands can update their own articles" on public.news using (((select auth.uid()) = brand_id)) with check (((select auth.uid()) = brand_id));
alter policy "Brands can delete their own articles" on public.news using (((select auth.uid()) = brand_id));
alter policy "Admins can view their own membership" on public.admins using (((select auth.uid()) = id));
alter policy "Customers can add items to their own pending orders" on public.order_items with check ((exists (select 1 from public.orders where orders.id = order_items.order_id and orders.customer_id = (select auth.uid()))));
alter policy "Users can update their own cart" on public.cart using (((select auth.uid()) = user_id)) with check (((select auth.uid()) = user_id));
alter policy "Users can delete their own cart items" on public.cart using (((select auth.uid()) = user_id));
alter policy "Customers can create their own orders" on public.orders with check (((select auth.uid()) = customer_id));
alter policy "Users can update their own reviews" on public.reviews using (((select auth.uid()) = user_id)) with check (((select auth.uid()) = user_id));
alter policy "Users can delete their own reviews" on public.reviews using (((select auth.uid()) = user_id));
alter policy "Brands visible if approved, own, or admin" on public.brands using (((status = 'approved'::text) or ((select auth.uid()) = id) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))));
alter policy "Collections visible if approved, own, or admin" on public.collections using ((((select auth.uid()) = brand_id) or (exists (select 1 from public.brands where brands.id = collections.brand_id and brands.status = 'approved'::text)) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))));
alter policy "Events visible if approved, own, or admin" on public.events using ((((select auth.uid()) = brand_id) or (exists (select 1 from public.brands where brands.id = events.brand_id and brands.status = 'approved'::text)) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))));
alter policy "Articles visible if approved, own, or admin" on public.news using ((((select auth.uid()) = brand_id) or (exists (select 1 from public.brands where brands.id = news.brand_id and brands.status = 'approved'::text)) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))));
alter policy "Products visible if approved, own, or admin" on public.products using ((((select auth.uid()) = brand_id) or (exists (select 1 from public.brands where brands.id = products.brand_id and brands.status = 'approved'::text)) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))));
alter policy "Customers visible to self or admin" on public.customers using ((((select auth.uid()) = id) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))));
alter policy "Order items visible to buyer, selling brand, or admin" on public.order_items using ((((select auth.uid()) = brand_id) or (exists (select 1 from public.orders where orders.id = order_items.order_id and orders.customer_id = (select auth.uid()))) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))));
alter policy "Orders visible to owning customer or admin" on public.orders using ((((select auth.uid()) = customer_id) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))));
alter policy "Variants visible if parent product is visible" on public.product_variants using ((exists (select 1 from public.products where products.id = product_variants.product_id and (((select auth.uid()) = products.brand_id) or (exists (select 1 from public.brands where brands.id = products.brand_id and brands.status = 'approved'::text)) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))))));
alter policy "Brands can insert variants for their own products" on public.product_variants with check ((exists (select 1 from public.products where products.id = product_variants.product_id and products.brand_id = (select auth.uid()))));
alter policy "Brands can update variants for their own products" on public.product_variants using ((exists (select 1 from public.products where products.id = product_variants.product_id and products.brand_id = (select auth.uid())))) with check ((exists (select 1 from public.products where products.id = product_variants.product_id and products.brand_id = (select auth.uid()))));
alter policy "Brands can delete variants for their own products" on public.product_variants using ((exists (select 1 from public.products where products.id = product_variants.product_id and products.brand_id = (select auth.uid()))));
alter policy "Payment splits visible to selling brand or admin" on public.payment_splits using ((((select auth.uid()) = brand_id) or (exists (select 1 from public.admins where admins.id = (select auth.uid())))));
alter policy "Admins can update their own profile" on public.admins using (((select auth.uid()) = id)) with check (((select auth.uid()) = id));
alter policy "Users can insert their own customer row" on public.customers with check ((((select auth.uid()) = id) and (not (exists (select 1 from public.admins where admins.id = (select auth.uid()))))));
alter policy "Brands can insert their own row" on public.brands with check ((((select auth.uid()) = id) and (not (exists (select 1 from public.admins where admins.id = (select auth.uid()))))));

------------------------------------------------------------------------------
-- 4. Duplicate unique indexes: every one of these tables has both a primary
--    key on id and a separate UNIQUE (id). Foreign keys that were bound to
--    the extra unique index are dropped and re-added unchanged, so they bind
--    to the primary key, then the extra constraints go.
------------------------------------------------------------------------------
alter table public.collections drop constraint lineups_brand_id_fkey;
alter table public.events drop constraint events_brand_id_fkey;
alter table public.news drop constraint news_brand_id_fkey;
alter table public.notifications drop constraint notifications_brand_id_fkey;
alter table public.order_items drop constraint order_items_brand_id_fkey;
alter table public.payment_splits drop constraint payment_splits_brand_id_fkey;
alter table public.products drop constraint products_brand_id_fkey;
alter table public.bookmarks drop constraint bookmarks_user_id_fkey;
alter table public.camera_pictures drop constraint camera_pictures_user_id_fkey;
alter table public.cart drop constraint cart_user_id_fkey;
alter table public.chats drop constraint chats_user_id_fkey;
alter table public.notifications drop constraint notifications_user_id_fkey;
alter table public.orders drop constraint orders_customer_id_fkey;
alter table public.reviews drop constraint reviews_user_id_fkey;
alter table public.order_items drop constraint order_items_product_id_fkey;
alter table public.product_variants drop constraint product_variants_product_id_fkey;
alter table public.reviews drop constraint reviews_product_id_fkey;

alter table public.brands drop constraint brands_id_key;
alter table public.camera_pictures drop constraint camera_pictures_id_key;
alter table public.cart drop constraint cart_id_key;
alter table public.chats drop constraint "Chats_chat_id_key";
alter table public.collections drop constraint lineups_id_key;
alter table public.customers drop constraint users_id_key;
alter table public.events drop constraint events_id_key;
alter table public.news drop constraint news_id_key;
alter table public.notifications drop constraint notifications_id_key;
alter table public.products drop constraint products_id_key;
alter table public.reviews drop constraint reviews_id_key;

alter table public.collections add constraint lineups_brand_id_fkey foreign key (brand_id) references public.brands(id) on update cascade on delete cascade;
alter table public.events add constraint events_brand_id_fkey foreign key (brand_id) references public.brands(id) on update cascade on delete cascade;
alter table public.news add constraint news_brand_id_fkey foreign key (brand_id) references public.brands(id) on update cascade on delete cascade;
alter table public.notifications add constraint notifications_brand_id_fkey foreign key (brand_id) references public.brands(id);
alter table public.order_items add constraint order_items_brand_id_fkey foreign key (brand_id) references public.brands(id);
alter table public.payment_splits add constraint payment_splits_brand_id_fkey foreign key (brand_id) references public.brands(id) on delete cascade;
alter table public.products add constraint products_brand_id_fkey foreign key (brand_id) references public.brands(id) on update cascade on delete cascade;
alter table public.bookmarks add constraint bookmarks_user_id_fkey foreign key (user_id) references public.customers(id) on delete cascade;
alter table public.camera_pictures add constraint camera_pictures_user_id_fkey foreign key (user_id) references public.customers(id) on update cascade on delete cascade;
alter table public.cart add constraint cart_user_id_fkey foreign key (user_id) references public.customers(id) on delete cascade;
alter table public.chats add constraint chats_user_id_fkey foreign key (user_id) references public.customers(id) on update cascade on delete cascade;
alter table public.notifications add constraint notifications_user_id_fkey foreign key (user_id) references public.customers(id) on delete cascade;
alter table public.orders add constraint orders_customer_id_fkey foreign key (customer_id) references public.customers(id);
alter table public.reviews add constraint reviews_user_id_fkey foreign key (user_id) references public.customers(id) on update cascade on delete cascade;
alter table public.order_items add constraint order_items_product_id_fkey foreign key (product_id) references public.products(id);
alter table public.product_variants add constraint product_variants_product_id_fkey foreign key (product_id) references public.products(id) on delete cascade;
alter table public.reviews add constraint reviews_product_id_fkey foreign key (product_id) references public.products(id) on delete cascade;

------------------------------------------------------------------------------
-- 5. Index every foreign key column, so joins and cascading deletes don't
--    scan whole tables.
------------------------------------------------------------------------------
create index if not exists bookmarks_user_id_idx on public.bookmarks (user_id);
create index if not exists camera_pictures_user_id_idx on public.camera_pictures (user_id);
create index if not exists cart_user_id_idx on public.cart (user_id);
create index if not exists cart_variant_id_idx on public.cart (variant_id);
create index if not exists chats_user_id_idx on public.chats (user_id);
create index if not exists collections_brand_id_idx on public.collections (brand_id);
create index if not exists collections_category_id_idx on public.collections (category_id);
create index if not exists collections_category_idx on public.collections (category);
create index if not exists events_brand_id_idx on public.events (brand_id);
create index if not exists news_brand_id_idx on public.news (brand_id);
create index if not exists notifications_brand_id_idx on public.notifications (brand_id);
create index if not exists notifications_user_id_idx on public.notifications (user_id);
create index if not exists order_items_brand_id_idx on public.order_items (brand_id);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);
create index if not exists order_items_variant_id_idx on public.order_items (variant_id);
create index if not exists orders_customer_id_idx on public.orders (customer_id);
create index if not exists products_brand_id_idx on public.products (brand_id);
create index if not exists products_category_id_idx on public.products (category_id);
create index if not exists reviews_user_id_idx on public.reviews (user_id);
