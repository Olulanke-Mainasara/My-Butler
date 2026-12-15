import { supabase } from "@/lib/supabase/client";
import type { Tables } from "@/types/database.types";

// Catalog pages load in batches with keyset ("cursor") pagination: each batch
// asks for the rows that come after the last one already loaded, ordered by a
// sort column plus `id` as a tie-break. Unlike page numbers, new items added
// while someone scrolls can't shift what comes next.

export const CATALOG_PAGE_SIZE = 24;
export const CATALOG_LEAD_SIZE = 12;

export type CatalogTable =
  | "products"
  | "collections"
  | "events"
  | "news"
  | "brands";

export type CatalogRow<T extends CatalogTable> = Tables<T>;

export type CatalogCursor = { sortValue: string; id: string };

type SortSpec = {
  column: "created_at" | "start_date" | "price" | "name";
  ascending: boolean;
};

export const CATALOG_SORT: Record<CatalogTable, SortSpec> = {
  products: { column: "created_at", ascending: false },
  collections: { column: "created_at", ascending: false },
  news: { column: "created_at", ascending: false },
  brands: { column: "created_at", ascending: false },
  // Same order the events page has always used.
  events: { column: "start_date", ascending: true },
};

// The orders a shopper can pick on the shop and collections pages. Anything
// else falls back to the table's default order above.
export const CATALOG_SORT_OPTIONS = {
  newest: { label: "Newest", spec: { column: "created_at", ascending: false } },
  oldest: { label: "Oldest", spec: { column: "created_at", ascending: true } },
  "price-asc": { label: "Price, low to high", spec: { column: "price", ascending: true } },
  "price-desc": { label: "Price, high to low", spec: { column: "price", ascending: false } },
  "a-z": { label: "Name, A to Z", spec: { column: "name", ascending: true } },
} as const satisfies Record<string, { label: string; spec: SortSpec }>;

export type CatalogSortKey = keyof typeof CATALOG_SORT_OPTIONS;

/**
 * Narrowing for a catalog grid. Every field is optional; an empty object is
 * the whole table in its default order. Price is in naira, like the price
 * column. Fields a table doesn't have (price on collections) are ignored.
 */
export type CatalogFilters = {
  categoryId?: number;
  brandId?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: CatalogSortKey;
};

const PRICED: CatalogTable[] = ["products"];
const CATEGORISED: CatalogTable[] = ["products", "collections"];
const BRANDED: CatalogTable[] = ["products", "collections", "events", "news"];
const NAMED: CatalogTable[] = ["products", "collections", "brands"];

function sortSpec(table: CatalogTable, filters?: CatalogFilters): SortSpec {
  const option = filters?.sort ? CATALOG_SORT_OPTIONS[filters.sort] : undefined;
  if (!option) return CATALOG_SORT[table];
  // Price only exists on products, and name only where NAMED says.
  if (option.spec.column === "price" && !PRICED.includes(table)) return CATALOG_SORT[table];
  if (option.spec.column === "name" && !NAMED.includes(table)) return CATALOG_SORT[table];
  return option.spec;
}

// PostgREST `or` filter for "rows after this cursor". The sort value is
// double-quoted because timestamps contain `:` and `.`, which are reserved
// characters inside `or(...)`, and a name can contain commas. Quotes and
// backslashes inside the value are escaped.
export function cursorFilter(
  table: CatalogTable,
  cursor: CatalogCursor,
  filters?: CatalogFilters,
): string {
  const { column, ascending } = sortSpec(table, filters);
  const op = ascending ? "gt" : "lt";
  const value = `"${cursor.sortValue.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  return `${column}.${op}.${value},and(${column}.eq.${value},id.${op}.${cursor.id})`;
}

// The cursor for the batch after `page`, or undefined when `page` was the
// last one (shorter than a full batch).
export function nextCursor<T extends CatalogTable>(
  table: T,
  page: CatalogRow<T>[],
  filters?: CatalogFilters,
): CatalogCursor | undefined {
  if (page.length < CATALOG_PAGE_SIZE) return undefined;
  const last = page[page.length - 1] as Record<string, unknown>;
  const raw = last[sortSpec(table, filters).column];
  const id = last.id;
  // Prices come back as numbers; the cursor carries every value as text.
  const sortValue = typeof raw === "number" ? String(raw) : raw;
  if (typeof sortValue !== "string" || typeof id !== "string") return undefined;
  return { sortValue, id };
}

// `%` and `_` are wildcards in ILIKE; a shopper typing them means the
// characters themselves.
function likePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

// The filter calls a catalog query needs. Kept loose so one helper serves
// every table: the tables lists above decide which columns exist.
type Filterable<Q> = {
  eq(column: string, value: unknown): Q;
  gte(column: string, value: unknown): Q;
  lte(column: string, value: unknown): Q;
  ilike(column: string, pattern: string): Q;
};

export function applyCatalogFilters<Q extends Filterable<Q>>(
  query: Q,
  table: CatalogTable,
  filters: CatalogFilters = {},
): Q {
  let q = query;
  if (filters.categoryId && CATEGORISED.includes(table)) q = q.eq("category_id", filters.categoryId);
  if (filters.brandId && BRANDED.includes(table)) q = q.eq("brand_id", filters.brandId);
  if (PRICED.includes(table)) {
    if (filters.minPrice != null) q = q.gte("price", filters.minPrice);
    if (filters.maxPrice != null) q = q.lte("price", filters.maxPrice);
  }
  const search = filters.search?.trim();
  if (search && NAMED.includes(table)) q = q.ilike("name", likePattern(search));
  return q;
}

// The newest (or, for events, soonest) items for a page's editorial sections.
// Returns the query builder so it can go straight into cache-helpers'
// useQuery.
export function getCatalogLead<T extends CatalogTable>(
  table: T,
  limit: number = CATALOG_LEAD_SIZE,
) {
  const { column, ascending } = CATALOG_SORT[table];
  return supabase
    .from(table)
    .select("*")
    .order(column, { ascending })
    .order("id", { ascending })
    .limit(limit);
}

export async function fetchCatalogPage<T extends CatalogTable>(
  table: T,
  cursor: CatalogCursor | null,
  filters?: CatalogFilters,
): Promise<CatalogRow<T>[]> {
  const { column, ascending } = sortSpec(table, filters);
  let query = applyCatalogFilters(
    supabase
      .from(table)
      .select("*")
      .order(column, { ascending })
      .order("id", { ascending }),
    table,
    filters,
  );
  if (cursor) query = query.or(cursorFilter(table, cursor, filters));
  const { data, error } = await query.limit(CATALOG_PAGE_SIZE);
  if (error) throw error;
  return (data ?? []) as CatalogRow<T>[];
}

// How many rows match, for the "24 products" line over a filtered grid.
export async function countCatalog(
  table: CatalogTable,
  filters?: CatalogFilters,
): Promise<number> {
  const { count, error } = await applyCatalogFilters(
    supabase.from(table).select("id", { count: "exact", head: true }),
    table,
    filters,
  );
  if (error) throw error;
  return count ?? 0;
}
