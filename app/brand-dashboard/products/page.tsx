"use client";

import { Suspense, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Link, useTransitionRouter } from "next-view-transitions";
import { Plus, ShoppingBag, Truck } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Button } from "@/components/Shad-UI/button";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import { NativeSelect } from "@/components/Custom-UI/Dashboard/NativeSelect";
import {
  EmptyState,
  PageHeader,
  Pill,
  RowsSkeleton,
  SearchField,
  SegmentedTabs,
  naira,
  shortDate,
} from "@/components/Custom-UI/Dashboard/kit";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import {
  getBrandProducts,
  getBrandVariantStock,
  getCategories,
  getCollections,
} from "@/lib/data/fetches";
import { buildItemSlugId } from "@/lib/utils";

const LOW_STOCK = 3;
type Tab = "all" | "low" | "out";

function ProductsPage() {
  const brand = useBrandProfile();
  const brandId = brand?.id ?? "";
  const router = useTransitionRouter();
  const params = useSearchParams();

  const [tab, setTab] = useState<Tab>(params.get("stock") === "low" ? "low" : "all");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const { data: products, isLoading } = useQuery(getBrandProducts(brandId), { enabled: !!brandId });
  const { data: variants } = useQuery(getBrandVariantStock(brandId), { enabled: !!brandId });
  const { data: categories } = useQuery(getCategories());
  const { data: collections } = useQuery(getCollections().eq("brand_id", brandId), {
    enabled: !!brandId,
  });

  const categoryName = new Map((categories ?? []).map((c) => [c.id, c.name]));
  const collectionName = new Map((collections ?? []).map((c) => [c.id, c.name]));

  // A product with sizes or colours sells from those, so its stock is theirs.
  const rows = useMemo(() => {
    const byProduct = new Map<string, { stock: number; count: number; low: boolean }>();
    for (const v of variants ?? []) {
      const entry = byProduct.get(v.product_id) ?? { stock: 0, count: 0, low: false };
      entry.stock += v.stock_quantity;
      entry.count += 1;
      entry.low ||= v.stock_quantity <= LOW_STOCK;
      byProduct.set(v.product_id, entry);
    }
    return (products ?? []).map((p) => {
      const v = byProduct.get(p.id);
      const stock = v ? v.stock : p.stock_quantity;
      return {
        ...p,
        stock,
        variantCount: v?.count ?? 0,
        out: stock === 0,
        low: stock === 0 || (v ? v.low : p.stock_quantity <= LOW_STOCK),
      };
    });
  }, [products, variants]);

  const counts = {
    all: rows.length,
    low: rows.filter((r) => r.low && !r.out).length,
    out: rows.filter((r) => r.out).length,
  };

  const shown = rows.filter((r) => {
    if (tab === "low" && !(r.low && !r.out)) return false;
    if (tab === "out" && !r.out) return false;
    if (categoryId && String(r.category_id) !== categoryId) return false;
    const q = search.trim().toLowerCase();
    return !q || r.name.toLowerCase().includes(q);
  });

  const usedCategories = (categories ?? []).filter((c) => rows.some((r) => r.category_id === c.id));
  const editHref = (p: { slug: string; id: string }) =>
    `/brand-dashboard/products/${buildItemSlugId(p.slug, p.id)}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products."
        aside={
          products
            ? counts.out + counts.low > 0
              ? `${counts.all} listed, ${counts.low + counts.out} need stock.`
              : `${counts.all} listed.`
            : null
        }
        actions={
          <Button asChild className="rounded-full">
            <Link href="/brand-dashboard/products/new">
              <Plus /> Add product
            </Link>
          </Button>
        }
      />

      {isLoading || !brand ? (
        <RowsSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No products yet"
          action={
            <Button asChild className="rounded-full">
              <Link href="/brand-dashboard/products/new">
                <Plus /> Add your first product
              </Link>
            </Button>
          }
        >
          Add photos, a price and your stock, and it goes up in the shop.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <SegmentedTabs
              label="Stock"
              value={tab}
              onChange={setTab}
              options={[
                { value: "all", label: "All", count: counts.all },
                { value: "low", label: "Running low", count: counts.low },
                { value: "out", label: "Sold out", count: counts.out },
              ]}
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <NativeSelect
                aria-label="Category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                wrapperClassName="sm:w-48"
                className="rounded-full bg-lightSurface pl-4 dark:bg-darkSurface"
              >
                <option value="">All categories</option>
                {usedCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
              <SearchField value={search} onChange={setSearch} placeholder="Search products" />
            </div>
          </div>

          {shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed py-12 text-center text-neutral-500">
              No products match.
            </p>
          ) : (
            <div className="overflow-hidden rounded-2xl border bg-lightSurface dark:bg-darkSurface">
              <table className="w-full text-left">
                <thead className="hidden border-b text-sm text-neutral-500 md:table-header-group">
                  <tr>
                    <th className="py-3 pr-3 pl-5 font-medium">Product</th>
                    <th className="px-3 py-3 font-medium">Category</th>
                    <th className="px-3 py-3 text-right font-medium">Price</th>
                    <th className="px-3 py-3 font-medium">Stock</th>
                    <th className="hidden py-3 pr-5 pl-3 font-medium xl:table-cell">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {shown.map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => router.push(editHref(p))}
                      className="group cursor-pointer transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900/60"
                    >
                      <td className="py-3 pr-3 pl-4 md:pl-5">
                        <Link
                          href={editHref(p)}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-3"
                        >
                          <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-neutral-200 dark:bg-neutral-800">
                            {p.product_images?.[0] ? (
                              <Image src={p.product_images[0]} alt="" fill sizes="56px" className="object-cover" />
                            ) : (
                              <ProductImageFallback compact />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium group-hover:underline group-hover:underline-offset-4">
                              {p.name}
                            </p>
                            <p className="truncate text-sm text-neutral-500">
                              {p.collection_id ? collectionName.get(p.collection_id) : "No collection"}
                              <span className="md:hidden">
                                {" · "}
                                {naira(p.price)}
                              </span>
                            </p>
                            <div className="mt-1 md:hidden">
                              <StockPill row={p} />
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td className="hidden px-3 py-3 text-sm md:table-cell">
                        {categoryName.get(p.category_id) ?? "—"}
                      </td>
                      <td className="hidden px-3 py-3 text-right tabular-nums md:table-cell">
                        <span className="inline-flex items-center gap-1.5">
                          {p.free_shipping ? (
                            <Truck className="size-3.5 text-neutral-400" aria-label="Free delivery" />
                          ) : null}
                          {naira(p.price)}
                        </span>
                      </td>
                      <td className="hidden px-3 py-3 md:table-cell">
                        <StockPill row={p} />
                      </td>
                      <td className="hidden py-3 pr-5 pl-3 text-sm text-neutral-500 xl:table-cell">
                        {shortDate(p.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StockPill({ row }: { row: { stock: number; out: boolean; low: boolean; variantCount: number } }) {
  const sizes = row.variantCount > 0 ? ` · ${row.variantCount} options` : "";
  if (row.out) return <Pill tone="bad">Sold out{sizes}</Pill>;
  if (row.low) return <Pill tone="warn">{row.stock} left{row.variantCount > 0 ? ", some low" : ""}{sizes}</Pill>;
  return <Pill tone="good">{row.stock} in stock{sizes}</Pill>;
}

export default function Products() {
  // Reads ?stock=low from the overview's "Running low" link.
  return (
    <Suspense fallback={<RowsSkeleton rows={6} />}>
      <ProductsPage />
    </Suspense>
  );
}
