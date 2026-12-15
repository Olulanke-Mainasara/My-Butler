"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { getCategories } from "@/lib/data/fetches";
import {
  CATALOG_SORT_OPTIONS,
  type CatalogFilters,
  type CatalogSortKey,
} from "@/lib/data/catalog";

/** The query-string keys the shop and collections pages filter on. */
export type CatalogParam = "category" | "brand" | "min" | "max" | "q" | "sort";

const toNumber = (value: string | null) => {
  if (value === null || value.trim() === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/**
 * Catalog filters kept in the URL, so a category tile can link straight to a
 * filtered shop, a filtered view can be shared, and Back undoes a filter.
 *
 * - `category` is the category's slug (`/shop?category=dresses`).
 * - `brand` is the brand's id; `min` and `max` are naira; `q` is a search.
 * - `sort` is a key of CATALOG_SORT_OPTIONS.
 *
 * Reads useSearchParams, so the page must render this under <Suspense>.
 */
export function useCatalogFilters() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { data: categories } = useQuery(getCategories());

  const categorySlug = params.get("category");
  const category = categories?.find((c) => c.slug === categorySlug);
  const sortParam = params.get("sort");
  const sort =
    sortParam && sortParam in CATALOG_SORT_OPTIONS ? (sortParam as CatalogSortKey) : undefined;

  const filters = useMemo<CatalogFilters>(
    () => ({
      // -1 matches nothing: an unknown slug shows an empty grid rather than
      // quietly showing everything.
      categoryId: categorySlug ? (category?.id ?? -1) : undefined,
      brandId: params.get("brand") || undefined,
      minPrice: toNumber(params.get("min")),
      maxPrice: toNumber(params.get("max")),
      search: params.get("q") || undefined,
      sort,
    }),
    [categorySlug, category?.id, params, sort],
  );

  /** Narrowing filters are on (sorting alone doesn't count). */
  const active =
    !!categorySlug ||
    !!filters.brandId ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    !!filters.search;

  const update = useCallback(
    (changes: Partial<Record<CatalogParam, string | null>>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const clear = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  return {
    filters,
    active,
    /** Still resolving `?category=` against the categories table. */
    resolving: !!categorySlug && !categories,
    categories: categories ?? [],
    category,
    categorySlug,
    sort,
    update,
    clear,
    get: (key: CatalogParam) => params.get(key),
  };
}

export type CatalogFilterState = ReturnType<typeof useCatalogFilters>;
