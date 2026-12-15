-- Categories now match the homepage's "Shop by category" tiles, so a tile can
-- open the shop filtered to its category and brands pick from the same list
-- when they add a product or collection.
--
-- After, in tile order: Dresses, Tops, Bottoms, Outerwear, Shoes, Bags,
-- Jewellery, Accessories, Scarves, Hats, Belts, Sunglasses, Watches, Sets,
-- Loungewear, Swimwear. Any other category goes.
--
-- What came before differs by database: the local seed had Clothing,
-- Footwear, Accessories, Jewellery, Bags and Kids; the hosted project had
-- Outerwear, Tops, Bottoms, Footwear, Accessories, Activewear, Formal Wear,
-- Streetwear, Loungewear and Techwear. So this works from whatever is there:
--
-- 1. Clothing and Footwear are renamed (to Tops and Shoes) rather than
--    replaced, so their ids, and everything pointing at them, stay put.
-- 2. The 16 are added, or updated where the slug already exists.
-- 3. Products in a broad category, or in one that's going, are sorted into
--    the 16 by their names; a name that doesn't place one falls back to the
--    closest tile for its old category. Collections follow their products.
-- 4. Categories outside the 16 are deleted, now that nothing points at them.
--
-- Brands can change a product's category afterwards.

alter table public.categories
  add column if not exists sort_order smallint not null default 0;

-- Deleting a category used to delete every product and collection in it.
-- Refuse instead; the legacy name column on collections is just cleared.
alter table public.products
  drop constraint if exists items_category_id_fkey,
  add constraint items_category_id_fkey foreign key (category_id)
    references public.categories (id) on update cascade on delete restrict;

alter table public.collections
  drop constraint if exists collections_category_id_fkey,
  add constraint collections_category_id_fkey foreign key (category_id)
    references public.categories (id) on update cascade on delete restrict,
  drop constraint if exists collections_category_fkey,
  add constraint collections_category_fkey foreign key (category)
    references public.categories (name) on update cascade on delete set null;

-- The hosted project's rows were inserted with explicit ids, which left the
-- id sequence behind them (its next id, 5, was taken). Move it past the
-- highest id before adding anything.
select setval(
  pg_get_serial_sequence('public.categories', 'id'),
  coalesce((select max(id) from public.categories), 0) + 1,
  false
);

do $$
begin
  if not exists (select 1 from public.categories where slug = 'tops') then
    update public.categories set name = 'Tops', slug = 'tops' where slug = 'clothing';
  end if;
  if not exists (select 1 from public.categories where slug = 'shoes') then
    update public.categories set name = 'Shoes', slug = 'shoes' where slug = 'footwear';
  end if;
end $$;

insert into public.categories (name, slug, description, sort_order) values
  ('Dresses', 'dresses', 'Dresses, gowns and minis', 1),
  ('Tops', 'tops', 'Shirts, tees, blouses, kaftans and hoodies', 2),
  ('Bottoms', 'bottoms', 'Trousers, skirts, shorts and wrappers', 3),
  ('Outerwear', 'outerwear', 'Jackets, coats, blazers and overshirts', 4),
  ('Shoes', 'shoes', 'Shoes, sandals, slides and heels', 5),
  ('Bags', 'bags', 'Totes, handbags, clutches and baskets', 6),
  ('Jewellery', 'jewellery', 'Necklaces, earrings, bracelets and rings', 7),
  ('Accessories', 'accessories', 'Everything else that finishes a look', 8),
  ('Scarves', 'scarves', 'Scarves, gele and head wraps', 9),
  ('Hats', 'hats', 'Caps, bucket hats, fila and berets', 10),
  ('Belts', 'belts', 'Belts', 11),
  ('Sunglasses', 'sunglasses', 'Sunglasses', 12),
  ('Watches', 'watches', 'Watches', 13),
  ('Sets', 'sets', 'Matching sets, suits, agbada and senator', 14),
  ('Loungewear', 'loungewear', 'Loungewear, robes and sleepwear', 15),
  ('Swimwear', 'swimwear', 'Swimsuits and cover-ups', 16)
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      sort_order = excluded.sort_order,
      updated_at = now();

-- The tile a category that's going maps to when a product's name doesn't
-- say. Anything not listed goes to Accessories, the catch-all tile.
create temporary table category_fallback (slug text primary key, tile text not null);
insert into category_fallback (slug, tile) values
  ('clothing', 'tops'),
  ('footwear', 'shoes'),
  ('kids', 'tops'),
  ('activewear', 'tops'),
  ('streetwear', 'tops'),
  ('techwear', 'outerwear'),
  ('formal-wear', 'sets');

-- Sort products out of the broad categories, and out of any that are going,
-- by name. First match wins, so "Crop Top and Skirt Set" is a set and
-- "Headwrap and Satin Jacket" is outerwear. Products already in a specific
-- tile (Jewellery, Bags...) are left alone.
with placed as (
  select
    p.id,
    case
      when p.name ~* 'sunglass|shades' then 'sunglasses'
      when p.name ~* '\ywatch(es)?\y' then 'watches'
      when p.name ~* '\ybelts?\y' then 'belts'
      when p.name ~* 'swim|bikini' then 'swimwear'
      when p.name ~* '\ysets?\y|\ysuits?\y|agbada|senator|two-piece|three-piece|co-ord|iro and buba|buba and sokoto' then 'sets'
      when p.name ~* 'lounge|pyjama|pajama|\yrobes?\y' then 'loungewear'
      when p.name ~* 'dress|gown|\ymini\y|\ymaxi\y' then 'dresses'
      when p.name ~* 'jacket|\ycoats?\y|overcoat|blazer|overshirt|gilet|cardigan' then 'outerwear'
      when p.name ~* 'trouser|\ypants?\y|jeans|skirt|shorts|sokoto|cargo|chino|wrapper' then 'bottoms'
      when p.name ~* '\yshirts?\y|\ytees?\y|t-shirt|\ytops?\y|blouse|kaftan|tunic|hoodie|sweatshirt|polo|\ybuba\y|camisole|tabard|waistcoat' then 'tops'
      when p.name ~* 'shoe|slides?\y|sandal|heels?\y|boot|sneaker|loafer|mule|slipper|trainer' then 'shoes'
      when p.name ~* '\ybags?\y|tote|clutch|basket|purse|backpack|pouch' then 'bags'
      when p.name ~* 'necklace|bracelet|\yrings?\y|earring|hoops?\y|bangle|pendant|anklet|brooch' then 'jewellery'
      when p.name ~* 'scarf|scarves|turban|\ygele\y|headwrap|head wrap' then 'scarves'
      when p.name ~* '\yhats?\y|\ycaps?\y|beanie|\yfila\y|beret' then 'hats'
      when c.sort_order = 0 then coalesce(f.tile, 'accessories')
    end as slug
  from public.products p
  join public.categories c on c.id = p.category_id
  left join category_fallback f on f.slug = c.slug
  where c.slug in ('tops', 'shoes', 'accessories') or c.sort_order = 0
)
update public.products p
set category_id = c.id
from placed
join public.categories c on c.slug = placed.slug
where p.id = placed.id
  and p.category_id <> c.id;

-- A collection in a broad category, or in one that's going, takes the
-- category most of its products are now in; a tie goes to the one that
-- comes first on the homepage.
update public.collections col
set category_id = top.category_id
from (
  select distinct on (p.collection_id) p.collection_id, p.category_id
  from public.products p
  join public.categories c on c.id = p.category_id
  where p.collection_id is not null
  group by p.collection_id, p.category_id, c.sort_order
  order by p.collection_id, count(*) desc, c.sort_order
) top
where top.collection_id = col.id
  and col.category_id in (
    select id from public.categories where slug in ('tops', 'shoes', 'accessories') or sort_order = 0
  );

-- Collections still in a category that's going (no products to go by) take
-- its fallback tile.
update public.collections col
set category_id = tile.id
from public.categories old
left join category_fallback f on f.slug = old.slug
join public.categories tile on tile.slug = coalesce(f.tile, 'accessories')
where col.category_id = old.id
  and old.sort_order = 0;

-- Everything has moved, so only the 16 tiles are left. The restrict foreign
-- keys above make this fail, rather than delete anything, if a product or
-- collection still points at one of them.
update public.collections set category = null
where category in (select name from public.categories where sort_order = 0);

delete from public.categories where sort_order = 0;

drop table category_fallback;
