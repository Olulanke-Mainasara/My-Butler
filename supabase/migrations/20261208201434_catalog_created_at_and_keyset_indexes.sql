-- Catalog pages load in batches ordered by (created_at, id), or (start_date, id)
-- for events. That needs a created_at on every row.
--
-- products, events and news had created_at with no default, so rows inserted
-- from the brand dashboard stored NULL (only the collection form set it).
-- Backfill, default to now() and require it on all five catalog tables. Each
-- column keeps its existing type (brands is timestamp, the rest timestamptz).

update public.products    set created_at = now() where created_at is null;
update public.collections set created_at = now() where created_at is null;
update public.events      set created_at = now() where created_at is null;
update public.news        set created_at = now() where created_at is null;
update public.brands      set created_at = now() where created_at is null;

alter table public.products
  alter column created_at set default now(),
  alter column created_at set not null;
alter table public.collections
  alter column created_at set default now(),
  alter column created_at set not null;
alter table public.events
  alter column created_at set default now(),
  alter column created_at set not null;
alter table public.news
  alter column created_at set default now(),
  alter column created_at set not null;
alter table public.brands
  alter column created_at set default now(),
  alter column created_at set not null;

-- Indexes matching each page's sort order, so "the next 24 after this item"
-- stays an index range scan as the catalog grows.
create index if not exists products_created_at_id_idx
  on public.products (created_at desc, id desc);
create index if not exists collections_created_at_id_idx
  on public.collections (created_at desc, id desc);
create index if not exists news_created_at_id_idx
  on public.news (created_at desc, id desc);
create index if not exists brands_created_at_id_idx
  on public.brands (created_at desc, id desc);
create index if not exists events_start_date_id_idx
  on public.events (start_date, id);
