"use client";

import Image from "next/image";
import { SearchX } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/Shad-UI/button";
import CatalogGrid from "@/components/Custom-UI/Catalog/CatalogGrid";
import { CatalogFilterBar } from "@/components/Custom-UI/Catalog/CatalogFilterBar";
import { categoryPhoto } from "@/components/Custom-UI/Catalog/category-photos";
import { countCatalog, type CatalogRow } from "@/lib/data/catalog";
import type { CatalogFilterState } from "@/hooks/use-catalog-filters";

type BrowsableTable = "products" | "collections";

/**
 * The filter bar over a catalog grid, with a count of what matches. Used at
 * the foot of the shop and collections pages, and as the whole page once a
 * filter is on.
 */
export function CatalogBrowser<T extends BrowsableTable>({
  table,
  state,
  heading,
  itemLabel,
  gridClassName,
  renderItem,
  skeleton,
}: {
  table: T;
  state: CatalogFilterState;
  heading?: string;
  /** Plural noun, e.g. "products". */
  itemLabel: string;
  gridClassName: string;
  renderItem: (item: CatalogRow<T>) => React.ReactNode;
  skeleton: React.ReactNode;
}) {
  const { data: count } = useQuery({
    queryKey: ["catalog-count", table, state.filters],
    queryFn: () => countCatalog(table, state.filters),
    enabled: !state.resolving,
  });

  return (
    <div className="space-y-6">
      {heading && (
        <h2 className="text-center text-3xl md:text-4xl">{heading}</h2>
      )}
      <CatalogFilterBar state={state} table={table} />

      <p className="text-sm text-neutral-500 tabular-nums" aria-live="polite">
        {count === undefined
          ? "\u00a0"
          : count === 1
            ? `1 ${itemLabel.replace(/s$/, "")}`
            : `${count.toLocaleString("en-NG")} ${itemLabel}`}
      </p>

      {state.resolving ? (
        skeleton
      ) : (
        <CatalogGrid
          table={table}
          filters={state.filters}
          itemLabel={itemLabel}
          gridClassName={gridClassName}
          renderItem={renderItem}
          skeleton={skeleton}
          emptyState={
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-16 text-center">
              <SearchX className="size-9 text-neutral-400" />
              <div className="space-y-1">
                <p className="text-xl font-semibold">Nothing matches yet</p>
                <p className="max-w-sm text-neutral-500">
                  {state.category
                    ? `No ${itemLabel} in ${state.category.name} with these filters. Brands add new pieces every week.`
                    : `No ${itemLabel} match these filters.`}
                </p>
              </div>
              <Button className="rounded-full" onClick={state.clear}>
                Clear filters
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}

/**
 * The top of a filtered catalog page: the category's photo and name when a
 * category is picked, otherwise the page's own title.
 */
export function CatalogFilterHeader({
  state,
  title,
}: {
  state: CatalogFilterState;
  /** The page's name, e.g. "Shop", shown when no category is picked. */
  title: string;
}) {
  const photo = categoryPhoto(state.categorySlug);
  const name = state.category?.name ?? title;
  const search = state.filters.search;

  if (photo) {
    return (
      <header className="relative h-56 overflow-hidden rounded-2xl bg-neutral-900 md:h-72">
        <Image src={photo} alt="" fill priority sizes="100vw" className="object-cover object-[50%_30%]" />
        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-6 text-white md:p-10">
          <p className="text-sm text-neutral-200 md:text-base">{title}</p>
          <h1 className="text-5xl leading-none font-semibold tracking-tight md:text-7xl">{name}</h1>
          {state.category?.description && (
            <p className="mt-1 max-w-lg text-sm text-neutral-200 md:text-base">
              {state.category.description}
            </p>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="space-y-1 pt-6">
      <h1 className="text-5xl leading-none font-semibold tracking-tight md:text-7xl">
        {name}
        {search && <span className="text-neutral-400"> for “{search}”</span>}
      </h1>
    </header>
  );
}
