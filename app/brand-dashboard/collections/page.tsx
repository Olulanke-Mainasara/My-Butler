"use client";

import { useState } from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { BookCopy, Pencil, Plus } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Button } from "@/components/Shad-UI/button";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import {
  EmptyState,
  PageHeader,
  SearchField,
  shortDate,
} from "@/components/Custom-UI/Dashboard/kit";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { getBrandProducts, getCategories, getCollections } from "@/lib/data/fetches";
import { buildItemSlugId } from "@/lib/utils";

export default function Collections() {
  const brand = useBrandProfile();
  const brandId = brand?.id ?? "";
  const [search, setSearch] = useState("");

  const { data: collections, isLoading } = useQuery(
    getCollections().eq("brand_id", brandId).order("created_at", { ascending: false }),
    { enabled: !!brandId },
  );
  const { data: products } = useQuery(getBrandProducts(brandId), { enabled: !!brandId });
  const { data: categories } = useQuery(getCategories());

  const categoryName = new Map((categories ?? []).map((c) => [c.id, c.name]));
  const productCount = new Map<string, number>();
  for (const p of products ?? []) {
    if (p.collection_id) productCount.set(p.collection_id, (productCount.get(p.collection_id) ?? 0) + 1);
  }
  const unsorted = (products ?? []).filter((p) => !p.collection_id).length;

  const q = search.trim().toLowerCase();
  const shown = (collections ?? []).filter((c) => !q || c.name.toLowerCase().includes(q));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Collections."
        aside={
          collections
            ? unsorted > 0
              ? `${collections.length} so far, ${unsorted} ${unsorted === 1 ? "product isn't" : "products aren't"} in one.`
              : `${collections.length} so far.`
            : null
        }
        description="Group pieces that belong together: a season, a drop, an occasion. Products don't have to be in one."
        actions={
          <Button asChild className="rounded-full">
            <Link href="/brand-dashboard/collections/new">
              <Plus /> New collection
            </Link>
          </Button>
        }
      />

      {isLoading || !brand ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="aspect-4/3 animate-pulse rounded-2xl bg-neutral-200/70 dark:bg-neutral-900" />
          ))}
        </div>
      ) : (collections ?? []).length === 0 ? (
        <EmptyState
          icon={BookCopy}
          title="No collections yet"
          action={
            <Button asChild className="rounded-full">
              <Link href="/brand-dashboard/collections/new">
                <Plus /> Create a collection
              </Link>
            </Button>
          }
        >
          A collection gets its own page in the shop, with a cover photo and a story.
        </EmptyState>
      ) : (
        <>
          <SearchField value={search} onChange={setSearch} placeholder="Search collections" />
          <ul className="grid gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((collection) => {
              const count = productCount.get(collection.id) ?? 0;
              return (
                <li key={collection.id}>
                  <Link
                    href={`/brand-dashboard/collections/${buildItemSlugId(collection.slug, collection.id)}`}
                    className="group block space-y-3"
                  >
                    <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-neutral-200 dark:bg-neutral-900">
                      {collection.display_image ? (
                        <Image
                          src={collection.display_image}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <ProductImageFallback name={collection.name} />
                      )}
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-black opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                        <Pencil className="size-3.5" /> Edit
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-lg font-semibold tracking-tight">{collection.name}</p>
                        <p className="text-sm text-neutral-500">
                          {collection.category_id ? categoryName.get(collection.category_id) : "No category"}
                          {" · "}
                          {count === 0 ? "No products yet" : `${count} ${count === 1 ? "product" : "products"}`}
                        </p>
                      </div>
                      <p className="shrink-0 pt-1 text-sm text-neutral-500">{shortDate(collection.created_at)}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          {shown.length === 0 && (
            <p className="rounded-2xl border border-dashed py-12 text-center text-neutral-500">
              No collections match.
            </p>
          )}
        </>
      )}
    </div>
  );
}
