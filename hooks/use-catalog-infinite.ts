import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  fetchCatalogPage,
  nextCursor,
  type CatalogCursor,
  type CatalogRow,
  type CatalogTable,
} from "@/lib/data/catalog";

// One catalog table, loaded a batch at a time. The query key contains the
// table name, so the provider's catalog refetch-on-focus rule applies to it.
// No maxPages: dropping earlier batches would make items vanish above the
// reader.
export function useCatalogInfinite<T extends CatalogTable>(table: T) {
  const query = useInfiniteQuery({
    queryKey: ["catalog-infinite", table],
    queryFn: ({ pageParam }) => fetchCatalogPage(table, pageParam),
    initialPageParam: null as CatalogCursor | null,
    getNextPageParam: (lastPage) => nextCursor(table, lastPage),
  });

  const pages = query.data?.pages;
  const items = useMemo<CatalogRow<T>[]>(() => pages?.flat() ?? [], [pages]);

  return {
    items,
    pagesLoaded: pages?.length ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    isFetchingNextPage: query.isFetchingNextPage,
    isFetchNextPageError: query.isFetchNextPageError,
    hasNextPage: query.hasNextPage,
    fetchNextPage: () => {
      void query.fetchNextPage();
    },
  };
}
