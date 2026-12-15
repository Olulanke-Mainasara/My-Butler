"use client";

import { useState } from "react";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Button } from "@/components/Shad-UI/button";
import { Input } from "@/components/Shad-UI/input";
import { ResponsiveDialog } from "@/components/Custom-UI/ResponsiveDialog";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { getBrandOptions } from "@/lib/data/fetches";
import { CATALOG_SORT_OPTIONS, type CatalogSortKey } from "@/lib/data/catalog";
import type { CatalogFilterState } from "@/hooks/use-catalog-filters";
import { cn } from "@/lib/utils";

const SORTS: Record<"products" | "collections", CatalogSortKey[]> = {
  products: ["newest", "price-asc", "price-desc", "a-z"],
  collections: ["newest", "oldest", "a-z"],
};

// Price bands in naira, matched to what Drape's brands actually charge.
const PRICE_BANDS: { label: string; min?: number; max?: number }[] = [
  { label: "Under ₦20,000", max: 20000 },
  { label: "₦20,000 to ₦50,000", min: 20000, max: 50000 },
  { label: "₦50,000 to ₦100,000", min: 50000, max: 100000 },
  { label: "Over ₦100,000", min: 100000 },
];

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

function priceLabel(min?: number, max?: number) {
  if (min !== undefined && max !== undefined) return `${naira(min)} to ${naira(max)}`;
  if (min !== undefined) return `From ${naira(min)}`;
  if (max !== undefined) return `Up to ${naira(max)}`;
  return "";
}

/** A rounded toggle: solid when on, outlined when off. */
function Pill({
  on,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-150",
        on
          ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
          : "border-neutral-300 hover:border-neutral-500 dark:border-neutral-700 dark:hover:border-neutral-500",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The shop's and collections' filter bar: a row of category pills that
 * sticks under the navbar, a sort menu, and a panel for brand, price and
 * search. Everything lives in the URL (see useCatalogFilters).
 */
export function CatalogFilterBar({
  state,
  table,
}: {
  state: CatalogFilterState;
  table: "products" | "collections";
}) {
  const { data: brands } = useQuery(getBrandOptions());
  const [open, setOpen] = useState(false);

  // The panel edits a draft and applies it in one go, so the grid doesn't
  // reload on every keystroke.
  const [draft, setDraft] = useState({ brand: "", min: "", max: "", q: "" });
  const openPanel = (next: boolean) => {
    if (next) {
      setDraft({
        brand: state.get("brand") ?? "",
        min: state.get("min") ?? "",
        max: state.get("max") ?? "",
        q: state.get("q") ?? "",
      });
    }
    setOpen(next);
  };
  const apply = () => {
    const min = draft.min.trim();
    const max = draft.max.trim();
    // A range typed backwards is read the right way round.
    const swap = min !== "" && max !== "" && Number(min) > Number(max);
    state.update({
      brand: draft.brand || null,
      min: swap ? max : min || null,
      max: swap ? min : max || null,
      q: draft.q.trim() || null,
    });
    setOpen(false);
  };

  const { filters } = state;
  const brandName = brands?.find((b) => b.id === filters.brandId)?.name;
  const priced = table === "products";
  const panelCount =
    (filters.brandId ? 1 : 0) +
    (priced && (filters.minPrice !== undefined || filters.maxPrice !== undefined) ? 1 : 0) +
    (filters.search ? 1 : 0);
  const sort = state.sort ?? "newest";

  const chips = [
    filters.brandId && {
      key: "brand",
      label: brandName ?? "One brand",
      clear: () => state.update({ brand: null }),
    },
    priced &&
      (filters.minPrice !== undefined || filters.maxPrice !== undefined) && {
        key: "price",
        label: priceLabel(filters.minPrice, filters.maxPrice),
        clear: () => state.update({ min: null, max: null }),
      },
    filters.search && {
      key: "q",
      label: `“${filters.search}”`,
      clear: () => state.update({ q: null }),
    },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  return (
    <div className="sticky top-16 z-30 -mx-4 border-b bg-lightBackground px-4 py-3 md:-mx-5 md:px-5 dark:bg-darkBackground">
      <div className="flex items-center gap-3">
        <div
          role="group"
          aria-label="Categories"
          className="flex min-w-0 flex-1 gap-2 overflow-x-auto scrollbar-none [scrollbar-width:none]"
        >
          <Pill on={!state.categorySlug} onClick={() => state.update({ category: null })}>
            All
          </Pill>
          {state.categories.map((category) => (
            <Pill
              key={category.id}
              on={state.categorySlug === category.slug}
              onClick={() =>
                state.update({
                  category: state.categorySlug === category.slug ? null : category.slug,
                })
              }
            >
              {category.name}
            </Pill>
          ))}
        </div>

        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <SortMenu table={table} value={sort} onChange={(v) => state.update({ sort: v === "newest" ? null : v })} />
          <FiltersButton count={panelCount} onClick={() => openPanel(true)} />
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 md:hidden">
        <SortMenu table={table} value={sort} onChange={(v) => state.update({ sort: v === "newest" ? null : v })} />
        <FiltersButton count={panelCount} onClick={() => openPanel(true)} />
      </div>

      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              className="group inline-flex items-center gap-1.5 rounded-full bg-neutral-200 py-1 pr-2 pl-3 text-sm dark:bg-neutral-800"
            >
              {chip.label}
              <X className="size-3.5 opacity-60 transition-opacity group-hover:opacity-100" />
              <span className="sr-only">Remove filter</span>
            </button>
          ))}
          <button
            type="button"
            onClick={state.clear}
            className="px-2 text-sm text-neutral-500 underline-offset-4 hover:text-current hover:underline"
          >
            Clear all
          </button>
        </div>
      )}

      <ResponsiveDialog
        open={open}
        onOpenChange={openPanel}
        trigger={<span className="hidden" />}
        title="Filters"
        description={priced ? "Narrow the shop by brand, price or name." : "Narrow collections by brand or name."}
      >
        <form
          className="space-y-8"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <fieldset className="space-y-3">
            <legend className="mb-3 font-semibold">Search</legend>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500" />
              <Input
                value={draft.q}
                onChange={(e) => setDraft({ ...draft, q: e.target.value })}
                placeholder={priced ? "Agbada, denim jacket, tote…" : "Collection name"}
                className="rounded-full pl-9"
                aria-label="Search by name"
              />
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 font-semibold">Brand</legend>
            <div className="flex flex-wrap gap-2">
              <Pill on={!draft.brand} onClick={() => setDraft({ ...draft, brand: "" })}>
                Any brand
              </Pill>
              {(brands ?? []).map((brand) => (
                <Pill
                  key={brand.id}
                  on={draft.brand === brand.id}
                  onClick={() => setDraft({ ...draft, brand: draft.brand === brand.id ? "" : brand.id })}
                  className="inline-flex items-center gap-2 py-1.5 pl-1.5"
                >
                  <UserAvatar src={brand.profile_picture} name={brand.name} kind="brand" size={24} />
                  {brand.name}
                </Pill>
              ))}
            </div>
          </fieldset>

          {priced && (
            <fieldset>
              <legend className="mb-3 font-semibold">Price</legend>
              <div className="flex flex-wrap gap-2">
                {PRICE_BANDS.map((band) => {
                  const on =
                    draft.min === (band.min?.toString() ?? "") &&
                    draft.max === (band.max?.toString() ?? "");
                  return (
                    <Pill
                      key={band.label}
                      on={on}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          min: on ? "" : (band.min?.toString() ?? ""),
                          max: on ? "" : (band.max?.toString() ?? ""),
                        })
                      }
                    >
                      {band.label}
                    </Pill>
                  );
                })}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="space-y-1.5 text-sm">
                  <span className="text-neutral-500">Lowest (₦)</span>
                  <Input
                    inputMode="numeric"
                    value={draft.min}
                    onChange={(e) => setDraft({ ...draft, min: e.target.value.replace(/[^\d]/g, "") })}
                    placeholder="0"
                  />
                </label>
                <label className="space-y-1.5 text-sm">
                  <span className="text-neutral-500">Highest (₦)</span>
                  <Input
                    inputMode="numeric"
                    value={draft.max}
                    onChange={(e) => setDraft({ ...draft, max: e.target.value.replace(/[^\d]/g, "") })}
                    placeholder="Any"
                  />
                </label>
              </div>
            </fieldset>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1 rounded-full"
              onClick={() => setDraft({ brand: "", min: "", max: "", q: "" })}
            >
              Reset
            </Button>
            <Button type="submit" className="flex-1 rounded-full">
              Show results
            </Button>
          </div>
        </form>
      </ResponsiveDialog>
    </div>
  );
}

function SortMenu({
  table,
  value,
  onChange,
}: {
  table: "products" | "collections";
  value: CatalogSortKey;
  onChange: (value: CatalogSortKey) => void;
}) {
  return (
    <label className="relative inline-flex flex-1 md:flex-none">
      <span className="sr-only">Sort by</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as CatalogSortKey)}
        className="h-10 w-full appearance-none rounded-full border border-neutral-300 bg-transparent pr-9 pl-4 text-sm font-medium transition-colors hover:border-neutral-500 focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:outline-none dark:border-neutral-700 dark:hover:border-neutral-500 dark:focus-visible:ring-neutral-300"
      >
        {SORTS[table].map((key) => (
          <option key={key} value={key}>
            {CATALOG_SORT_OPTIONS[key].label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
    </label>
  );
}

function FiltersButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      className="h-10 flex-1 rounded-full border-neutral-300 bg-transparent md:flex-none dark:border-neutral-700 dark:bg-transparent"
    >
      <SlidersHorizontal />
      Filters
      {count > 0 && (
        <span className="grid size-5 place-items-center rounded-full bg-black text-xs text-white tabular-nums dark:bg-white dark:text-black">
          {count}
        </span>
      )}
    </Button>
  );
}
