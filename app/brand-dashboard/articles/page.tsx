"use client";

import { useState } from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { Clock, Newspaper, Plus } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Button } from "@/components/Shad-UI/button";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import {
  EmptyState,
  PageHeader,
  RowsSkeleton,
  SearchField,
  longDate,
} from "@/components/Custom-UI/Dashboard/kit";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { getArticles } from "@/lib/data/fetches";
import { buildItemSlugId } from "@/lib/utils";

export default function Articles() {
  const brand = useBrandProfile();
  const brandId = brand?.id ?? "";
  const [search, setSearch] = useState("");

  const { data: articles, isLoading } = useQuery(
    getArticles().eq("brand_id", brandId).order("created_at", { ascending: false }),
    { enabled: !!brandId },
  );

  const q = search.trim().toLowerCase();
  const shown = (articles ?? []).filter(
    (a) => !q || a.title.toLowerCase().includes(q) || a.tags?.some((t) => t.toLowerCase().includes(q)),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Articles."
        aside={articles ? `${articles.length} published.` : null}
        description="Stories from your studio: how a piece is made, the people behind it, what's coming next. They show up in News."
        actions={
          <Button asChild className="rounded-full">
            <Link href="/brand-dashboard/articles/new">
              <Plus /> Write an article
            </Link>
          </Button>
        }
      />

      {isLoading || !brand ? (
        <RowsSkeleton rows={4} />
      ) : (articles ?? []).length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="Nothing published yet"
          action={
            <Button asChild className="rounded-full">
              <Link href="/brand-dashboard/articles/new">
                <Plus /> Write your first article
              </Link>
            </Button>
          }
        >
          Shoppers follow brands with a story. Tell yours.
        </EmptyState>
      ) : (
        <>
          <SearchField value={search} onChange={setSearch} placeholder="Search titles and tags" />
          <ul className="divide-y overflow-hidden rounded-2xl border bg-lightSurface dark:bg-darkSurface">
            {shown.map((article) => (
              <li key={article.id}>
                <Link
                  href={`/brand-dashboard/articles/${buildItemSlugId(article.slug, article.id)}`}
                  className="group flex gap-4 p-4 transition-colors hover:bg-neutral-50 md:items-center md:gap-5 md:p-5 dark:hover:bg-neutral-900/60"
                >
                  <div className="relative aspect-4/3 w-28 shrink-0 overflow-hidden rounded-xl bg-neutral-200 md:w-40 dark:bg-neutral-800">
                    {article.display_image ? (
                      <Image src={article.display_image} alt="" fill sizes="160px" className="object-cover" />
                    ) : (
                      <ProductImageFallback compact />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight group-hover:underline group-hover:underline-offset-4">
                      {article.title}
                    </p>
                    {article.description ? (
                      <p className="hidden line-clamp-2 text-neutral-500 md:block">{article.description}</p>
                    ) : null}
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-500">
                      <span>{longDate(article.created_at)}</span>
                      {article.reading_time_minutes ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" /> {article.reading_time_minutes} min read
                        </span>
                      ) : null}
                      {article.author ? <span>By {article.author}</span> : null}
                    </p>
                    {article.tags && article.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {article.tags.slice(0, 4).map((tag) => (
                          <span key={tag} className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs dark:bg-neutral-900">
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {shown.length === 0 && (
            <p className="rounded-2xl border border-dashed py-12 text-center text-neutral-500">No articles match.</p>
          )}
        </>
      )}
    </div>
  );
}
