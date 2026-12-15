"use client";

import { Fragment, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/Shad-UI/button";
import { useCatalogInfinite } from "@/hooks/use-catalog-infinite";
import type { CatalogFilters, CatalogRow, CatalogTable } from "@/lib/data/catalog";

// Batches 2 and 3 load on their own as the reader nears the end of the grid;
// after that a button takes over so the footer and anything below stay
// reachable.
const AUTO_LOAD_PAGES = 3;
// Start loading the next batch a little before the end of the grid is visible.
const SENTINEL_MARGIN = "0px 0px 800px 0px";

type CatalogGridProps<T extends CatalogTable> = {
  table: T;
  heading?: string;
  /** Plural noun for buttons and labels, e.g. "products". */
  itemLabel: string;
  gridClassName: string;
  renderItem: (item: CatalogRow<T>) => React.ReactNode;
  skeleton: React.ReactNode;
  /** Shown when the first batch is empty or fails. Nothing by default. */
  emptyState?: React.ReactNode;
  /** Narrows the grid; see CatalogFilters. */
  filters?: CatalogFilters;
};

export function CatalogGrid<T extends CatalogTable>({
  table,
  heading,
  itemLabel,
  gridClassName,
  renderItem,
  skeleton,
  emptyState = null,
  filters,
}: CatalogGridProps<T>) {
  const {
    items,
    pagesLoaded,
    isLoading,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
  } = useCatalogInfinite(table, filters);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const shouldAutoLoad =
    pagesLoaded > 0 &&
    pagesLoaded < AUTO_LOAD_PAGES &&
    hasNextPage &&
    !isFetchingNextPage &&
    !isFetchNextPageError;

  // fetchNextPage is a new function each render; keep the latest in a ref so
  // the observer isn't torn down and re-created on every render.
  const fetchNextPageRef = useRef(fetchNextPage);
  useEffect(() => {
    fetchNextPageRef.current = fetchNextPage;
  });

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!shouldAutoLoad || !sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          fetchNextPageRef.current();
        }
      },
      { rootMargin: SENTINEL_MARGIN },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [shouldAutoLoad]);

  if (isLoading) return <>{skeleton}</>;
  if ((isError && pagesLoaded === 0) || items.length === 0) {
    return <>{emptyState}</>;
  }

  const showMoreButton =
    pagesLoaded >= AUTO_LOAD_PAGES &&
    hasNextPage &&
    !isFetchingNextPage &&
    !isFetchNextPageError;

  return (
    <div className="space-y-6">
      {heading ? (
        <p className="text-center text-3xl md:text-4xl">{heading}</p>
      ) : null}

      <div className={gridClassName} aria-busy={isFetchingNextPage}>
        {items.map((item) => (
          <Fragment key={item.id}>{renderItem(item)}</Fragment>
        ))}
      </div>

      <div ref={sentinelRef} aria-hidden="true" />

      {isFetchingNextPage ? (
        <div className="flex justify-center py-4">
          <Loader2
            className="size-6 animate-spin text-neutral-500"
            aria-label={`Loading more ${itemLabel}`}
          />
        </div>
      ) : null}

      {isFetchNextPageError ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-neutral-600 dark:text-neutral-400">
            Couldn&rsquo;t load more.
          </p>
          <Button variant="outline" onClick={fetchNextPage}>
            Try again
          </Button>
        </div>
      ) : null}

      {showMoreButton ? (
        <div className="flex justify-center py-4">
          <Button variant="outline" onClick={fetchNextPage}>
            Show more {itemLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default CatalogGrid;
