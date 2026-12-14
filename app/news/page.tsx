"use client";

import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import ArticleCard from "@/components/Custom-UI/Cards/ArticleCard";
import CatalogGrid from "@/components/Custom-UI/Catalog/CatalogGrid";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { ListPlaceholder } from "@/components/Custom-UI/Placeholders/ListPlaceholder";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import LaunchPage from "@/components/Custom-UI/Launch/LaunchPage";
import { LAUNCH_PAGES } from "@/components/Custom-UI/Launch/launch-pages";
import { LAUNCH_MODE } from "@/lib/launch/mode";
import { getCatalogLead } from "@/lib/data/catalog";
import { buildItemSlugId, convertRawDateToReadableDate } from "@/lib/utils";

function NewsLive() {
  // The newest stories feed the lead and the row under it; every story
  // loads in batches in the grid at the end of the page.
  const { data: articles, isLoading, isError } = useQuery(getCatalogLead("news"));
  const [lead, ...rest] = articles ?? [];
  const next = rest.slice(0, 3);

  return (
    <main className="mt-19 space-y-16 px-4 pb-10 md:space-y-20 md:px-5">
      <header className="flex flex-col gap-3 pt-6 md:flex-row md:items-center md:justify-between">
        <h1 className="text-6xl font-semibold leading-none tracking-tight md:text-8xl">News</h1>
        <p className="max-w-sm text-neutral-600 dark:text-neutral-400">
          Brand stories, launch notes and style guides from the labels on Drape.
        </p>
      </header>

      {lead ? (
        <Link
          href={`/news/${buildItemSlugId(lead.slug, lead.id)}`}
          prefetch={false}
          className="group grid gap-6 border-t pt-8 md:grid-cols-5 md:gap-10"
        >
          <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-neutral-100 md:col-span-3 dark:bg-neutral-900">
            {lead.display_image ? (
              <Image
                src={lead.display_image}
                alt={lead.title}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 60vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            ) : (
              <ProductImageFallback name={lead.title} />
            )}
          </div>
          <div className="flex flex-col justify-center gap-4 md:col-span-2">
            <p className="text-sm text-neutral-500">
              Lead story
              {lead.created_at && ` · ${convertRawDateToReadableDate(lead.created_at)}`}
              {lead.reading_time_minutes ? ` · ${lead.reading_time_minutes} min read` : ""}
            </p>
            <h2 className="text-4xl font-semibold leading-[1.05] tracking-tight decoration-2 underline-offset-[6px] group-hover:underline md:text-5xl">
              {lead.title}
            </h2>
            {lead.description && (
              <p className="line-clamp-4 text-lg text-neutral-600 dark:text-neutral-400">
                {lead.description}
              </p>
            )}
            {lead.author && (
              <p className="flex items-center gap-2 text-sm">
                <UserAvatar name={lead.author} size={28} />
                {lead.author}
              </p>
            )}
            <span className="mt-2 inline-flex items-center gap-1.5 font-medium">
              Read the story
              <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
            </span>
          </div>
        </Link>
      ) : isLoading ? (
        <div className="grid gap-6 border-t pt-8 md:grid-cols-5 md:gap-10">
          <div className="aspect-4/3 animate-pulse rounded-2xl bg-neutral-200 md:col-span-3 dark:bg-neutral-900" />
          <div className="space-y-4 md:col-span-2">
            <div className="h-4 w-40 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-12 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-24 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
          </div>
        </div>
      ) : (
        <ListPlaceholder label="stories" isError={isError} />
      )}

      {next.length > 0 && (
        <section className="grid gap-8 border-t pt-8 md:grid-cols-3">
          {next.map((article) => (
            <ArticleCard key={article.id} item={article} />
          ))}
        </section>
      )}

      {lead && (
        <section className="space-y-8">
          <h2 className="text-4xl font-semibold tracking-tight md:text-5xl">All stories</h2>
          <CatalogGrid
            table="news"
            itemLabel="stories"
            gridClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10 xl:gap-x-8"
            renderItem={(article) => <ArticleCard item={article} />}
            skeleton={<LoadingSkeleton />}
          />
        </section>
      )}
    </main>
  );
}

export default function News() {
  // Launch mode: no catalog queries, just the news launch page.
  return LAUNCH_MODE ? <LaunchPage {...LAUNCH_PAGES.news} /> : <NewsLive />;
}
