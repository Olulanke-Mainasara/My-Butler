"use client";

import { Suspense, useEffect, useRef } from "react";
import LaunchPage from "@/components/Custom-UI/Launch/LaunchPage";
import { LAUNCH_PAGES } from "@/components/Custom-UI/Launch/launch-pages";
import { LAUNCH_MODE } from "@/lib/launch/mode";
import {
  FeaturedChip,
  HeroSkeleton,
  HERO_FRAME,
  HERO_SHADE,
} from "@/components/Custom-UI/Catalog/CatalogHero";
import CollectionCard from "@/components/Custom-UI/Cards/CollectionCard";
import Image from "next/image";
import { getCatalogLead } from "@/lib/data/catalog";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { ListPlaceholder } from "@/components/Custom-UI/Placeholders/ListPlaceholder";
import { CatalogBrowser, CatalogFilterHeader } from "@/components/Custom-UI/Catalog/CatalogBrowser";
import { useCatalogFilters, type CatalogFilterState } from "@/hooks/use-catalog-filters";
import { Link } from "next-view-transitions";
import { ArrowRight } from "lucide-react";
import { buildItemSlugId } from "@/lib/utils";

const COLLECTION_GRID = "grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 xl:gap-8";

function CollectionsLive() {
  const state = useCatalogFilters();

  // Turning a filter on swaps the editorial page for the results, and
  // clearing swaps it back: start each at its top.
  const wasActive = useRef(state.active);
  useEffect(() => {
    if (wasActive.current !== state.active) window.scrollTo({ top: 0 });
    wasActive.current = state.active;
  }, [state.active]);

  return state.active ? (
    <CollectionsResults state={state} />
  ) : (
    <CollectionsEditorial state={state} />
  );
}

/** Collections narrowed by category, brand or search. */
function CollectionsResults({ state }: { state: CatalogFilterState }) {
  return (
    <main className="mt-19 space-y-6 px-4 pb-5 md:px-5">
      <CatalogFilterHeader state={state} title="Collections" />
      <CatalogBrowser
        table="collections"
        state={state}
        itemLabel="collections"
        gridClassName={COLLECTION_GRID}
        renderItem={(collection) => <CollectionCard item={collection} />}
        skeleton={<LoadingSkeleton />}
      />
    </main>
  );
}

function CollectionsEditorial({ state }: { state: CatalogFilterState }) {
  // The newest collections feed the featured slot and the grid under it;
  // the full catalog loads in batches in the grid at the end of the page.
  const {
    data: collections,
    isLoading,
    isError,
  } = useQuery(getCatalogLead("collections"));

  // Lead with one featured collection, then keep it out of the grid
  // directly beneath it so it isn't shown twice in a row.
  const [featured, ...rest] = collections ?? [];

  return (
    <main className="space-y-16 mt-19 pb-5">
      <section className="px-4 md:px-5">
        {featured ? (
          <Link
            href={`/collections/${buildItemSlugId(featured.slug, featured.id)}`}
            prefetch={false}
            className={HERO_FRAME}
          >
            <Image
              src={featured.display_image ?? "/Photos/pages/collections-1.jpg"}
              alt={featured.name}
              fill
              sizes="100vw"
              priority
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className={HERO_SHADE} />

            <div className="absolute inset-x-0 bottom-0 p-6 md:p-10 xl:p-14 max-w-xl flex flex-col gap-3 text-white">
              <FeaturedChip>Featured collection</FeaturedChip>
              <h1 className="text-4xl md:text-6xl xl:text-7xl font-semibold leading-[0.95] tracking-tight">
                {featured.name}
              </h1>
              {featured.description && (
                <p className="text-sm md:text-base opacity-85 line-clamp-2">
                  {featured.description}
                </p>
              )}
              <span className="inline-flex items-center gap-1.5 mt-1 text-sm md:text-base font-medium">
                Explore the collection
                <ArrowRight size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ) : isLoading ? (
          <HeroSkeleton />
        ) : (
          <ListPlaceholder label="collections" isError={isError} />
        )}
      </section>

      <section className="px-4 md:px-5">
        {isLoading ? (
          <LoadingSkeleton length={3} height="aspect-3/4 h-auto md:h-auto" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 xl:gap-8">
            {rest.slice(0, 6).map((collection) => (
              <CollectionCard item={collection} key={collection.id} />
            ))}
          </div>
        )}
      </section>

      <section className="lg:mx-auto xl:w-4/5 lg:max-w-3xl xl:max-w-full py-14 px-4 xl:px-0 relative grid grid-cols-2 gap-2 lg:gap-5 xl:gap-8 items-center">
        <div className="h-44 md:h-60 rounded-xl relative object-cover object-top overflow-hidden">
          <Image
            src={"/Photos/pages/collections-styles.jpg"}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority
            alt="A woman in a bold green knit and colour-block trousers"
            className="w-full h-full object-cover object-top"
          />
        </div>
        <p className="font-display font-semibold tracking-tight text-5xl md:text-6xl xl:text-8xl p-2">
          Different{" "}
          <span className="text-brandLight dark:text-brandDark">styles</span>
        </p>
        <p className="font-display font-semibold tracking-tight text-5xl md:text-6xl xl:text-8xl text-right p-2">
          Different{" "}
          <span className="text-brandLight dark:text-brandDark">stories</span>
        </p>
        <div className="h-44 md:h-60 rounded-xl relative object-cover object-top overflow-hidden">
          <Image
            src={"/Photos/pages/collections-stories.jpg"}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority
            alt="A couple in traditional Nigerian agbada and iro"
            className="w-full h-full object-cover object-top"
          />
        </div>
      </section>

      <section className="space-y-4 pb-14 px-4 xl:px-5">
        <h2 className="text-center text-4xl md:text-5xl font-semibold tracking-tight">
          Everyone gets something
        </h2>
        <div className="grid md:grid-cols-3 gap-4 md:gap-5 mx-auto xl:w-full">
          <div className="rounded-xl row-span-2 relative overflow-hidden">
            <Image
              src={"/Photos/pages/collections-1.jpg"}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              alt="Women in matching gold tops and print skirts"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="h-44 md:h-52 xl:h-60 rounded-xl relative overflow-hidden">
            <Image
              src={"/Photos/pages/collections-2.jpg"}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              alt="A woman in a brown sequined gown and matching gele"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="h-44 md:h-52 xl:h-60 rounded-xl col-start-2 relative overflow-hidden">
            <Image
              src={"/Photos/pages/collections-3.jpg"}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              alt="A woman in a kente set on the beach at dusk"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="hidden md:block rounded-xl row-start-1 col-start-3 row-span-2 relative overflow-hidden">
            <Image
              src={"/Photos/pages/collections-4.jpg"}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              alt="A man in a floral-print shirt lying on red sand"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </section>

      <section className="px-4 md:px-5">
        <CatalogBrowser
          table="collections"
          state={state}
          heading="All collections"
          itemLabel="collections"
          gridClassName={COLLECTION_GRID}
          renderItem={(collection) => <CollectionCard item={collection} />}
          skeleton={<LoadingSkeleton />}
        />
      </section>
    </main>
  );
};

export default function Collections() {
  // Launch mode: no catalog queries, just the collections launch page.
  // The live page reads its filters from the URL, which needs a Suspense
  // boundary for the build to prerender the page around it.
  return LAUNCH_MODE ? (
    <LaunchPage {...LAUNCH_PAGES.collections} />
  ) : (
    <Suspense
      fallback={
        <main className="mt-19 px-4 md:px-5">
          <HeroSkeleton />
        </main>
      }
    >
      <CollectionsLive />
    </Suspense>
  );
}
