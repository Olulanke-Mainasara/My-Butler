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

export const CATALOG_SORT: Record<
  CatalogTable,
  { column: "created_at" | "start_date"; ascending: boolean }
> = {
  products: { column: "created_at", ascending: false },
  collections: { column: "created_at", ascending: false },
  news: { column: "created_at", ascending: false },
  brands: { column: "created_at", ascending: false },
  // Same order the events page has always used.
  events: { column: "start_date", ascending: true },
};

// PostgREST `or` filter for "rows after this cursor". The sort value is
// double-quoted because timestamps contain `:` and `.`, which are reserved
// characters inside `or(...)`.
export function cursorFilter(
  table: CatalogTable,
  cursor: CatalogCursor,
): string {
  const { column, ascending } = CATALOG_SORT[table];
  const op = ascending ? "gt" : "lt";
  const value = `"${cursor.sortValue}"`;
  return `${column}.${op}.${value},and(${column}.eq.${value},id.${op}.${cursor.id})`;
}

// The cursor for the batch after `page`, or undefined when `page` was the
// last one (shorter than a full batch).
export function nextCursor<T extends CatalogTable>(
  table: T,
  page: CatalogRow<T>[],
): CatalogCursor | undefined {
  if (page.length < CATALOG_PAGE_SIZE) return undefined;
  const last = page[page.length - 1] as Record<string, unknown>;
  const sortValue = last[CATALOG_SORT[table].column];
  const id = last.id;
  if (typeof sortValue !== "string" || typeof id !== "string") return undefined;
  return { sortValue, id };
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
): Promise<CatalogRow<T>[]> {
  const { column, ascending } = CATALOG_SORT[table];
  let query = supabase
    .from(table)
    .select("*")
    .order(column, { ascending })
    .order("id", { ascending });
  if (cursor) query = query.or(cursorFilter(table, cursor));
  const { data, error } = await query.limit(CATALOG_PAGE_SIZE);
  if (error) throw error;
  return (data ?? []) as CatalogRow<T>[];
}
