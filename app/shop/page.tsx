"use client";

import { Suspense, useEffect, useRef } from "react";
import CarouselWithSlideTracker from "@/components/Custom-UI/Carousel/CarouselWithSlideTracker";
import ProductCard from "@/components/Custom-UI/Cards/ProductCard";
import { getCatalogLead } from "@/lib/data/catalog";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { ListPlaceholder } from "@/components/Custom-UI/Placeholders/ListPlaceholder";
import { CatalogBrowser, CatalogFilterHeader } from "@/components/Custom-UI/Catalog/CatalogBrowser";
import { useCatalogFilters, type CatalogFilterState } from "@/hooks/use-catalog-filters";
import LaunchPage from "@/components/Custom-UI/Launch/LaunchPage";
import { LAUNCH_PAGES } from "@/components/Custom-UI/Launch/launch-pages";
import { LAUNCH_MODE } from "@/lib/launch/mode";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowRight, Star, Truck } from "lucide-react";
import { buildItemSlugId, convertRawPriceToReadablePrice } from "@/lib/utils";
import { FeaturedChip, HeroSkeleton, HERO_FRAME, HERO_SHADE } from "@/components/Custom-UI/Catalog/CatalogHero";

const STRIP = [
  { src: "/Photos/pages/shop-1.jpg", alt: "Women in matching print dresses under an orange evening sky" },
  { src: "/Photos/pages/events-2.jpg", alt: "A man in a printed shirt and teal trousers" },
  { src: "/Photos/pages/shop-4.jpg", alt: "A woman in a kente top against a dark doorway" },
  { src: "/Photos/pages/events-4.jpg", alt: "A man in a corduroy jacket, patterned tie and sunglasses" },
];

const PRODUCT_GRID =
  "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 md:gap-x-5 xl:gap-x-8";
const PRODUCT_SKELETON = (
  <LoadingSkeleton className="grid-cols-2" height="aspect-4/5 h-auto md:h-auto" />
);

function ShopLive() {
  const state = useCatalogFilters();

  // Turning a filter on swaps the editorial page for the results, and
  // clearing swaps it back: start each at its top.
  const wasActive = useRef(state.active);
  useEffect(() => {
    if (wasActive.current !== state.active) window.scrollTo({ top: 0 });
    wasActive.current = state.active;
  }, [state.active]);

  return state.active ? <ShopResults state={state} /> : <ShopEditorial state={state} />;
}

/** The shop narrowed by category, brand, price or search. */
function ShopResults({ state }: { state: CatalogFilterState }) {
  return (
    <main className="mt-19 space-y-6 px-4 pb-5 md:px-5">
      <CatalogFilterHeader state={state} title="Shop" />
      <CatalogBrowser
        table="products"
        state={state}
        itemLabel="products"
        gridClassName={PRODUCT_GRID}
        renderItem={(product) => <ProductCard item={product} />}
        skeleton={PRODUCT_SKELETON}
      />
    </main>
  );
}

function ShopEditorial({ state }: { state: CatalogFilterState }) {
  // The newest products feed the featured slot and the carousel; the full
  // catalog loads in batches in the grid at the end of the page.
  const { data: products, isLoading, isError } = useQuery(getCatalogLead("products"));

  // Lead with one featured product, then keep it out of the carousel so it
  // isn't shown twice in a row.
  const [featured, ...rest] = products ?? [];
  const gallery = featured?.product_images?.slice(1, 4) ?? [];
  const lowStock =
    featured?.stock_quantity !== undefined &&
    featured.stock_quantity > 0 &&
    featured.stock_quantity <= 10;

  return (
    <main className="space-y-16 mt-19 pb-5">
      <section className="px-4 md:px-5">
        {featured ? (
          <Link
            href={`/shop/${buildItemSlugId(featured.slug, featured.id)}`}
            prefetch={false}
            className={HERO_FRAME}
          >
            <Image
              src={featured.product_images?.[0] ?? "/Photos/pages/shop-1.jpg"}
              alt={featured.name}
              fill
              sizes="100vw"
              priority
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className={HERO_SHADE} />

            {gallery.length > 0 && (
              <div className="absolute top-4 right-4 md:top-6 md:right-6 hidden sm:flex">
                {gallery.map((src, i) => (
                  <div
                    key={i}
                    style={{ marginLeft: i === 0 ? 0 : "-1.25rem" }}
                    className={`relative size-16 md:size-20 rounded-lg overflow-hidden border-2 border-white/90 shadow-lg transition-transform duration-300 ease-out group-hover:rotate-0 ${
                      i % 2 === 0 ? "rotate-3" : "-rotate-3"
                    }`}
                  >
                    <Image src={src} alt="" fill sizes="80px" className="object-cover" />
                  </div>
                ))}
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 p-6 md:p-10 xl:p-14 max-w-3xl flex flex-col gap-4 text-white">
              <FeaturedChip>Featured product</FeaturedChip>
              <h1 className="text-4xl md:text-6xl xl:text-7xl font-semibold leading-[0.95] tracking-tight">
                {featured.name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm md:text-base text-neutral-200">
                <span className="text-lg md:text-xl font-semibold text-white tabular-nums">
                  {convertRawPriceToReadablePrice(featured.price)}
                </span>
                {featured.rating != null && (
                  <span className="flex items-center gap-1">
                    <Star size={16} className="fill-current" />
                    {featured.rating.toFixed(1)}
                    {featured.reviews_count != null && (
                      <span className="opacity-75">({featured.reviews_count})</span>
                    )}
                  </span>
                )}
                {featured.free_shipping && (
                  <span className="flex items-center gap-1.5">
                    <Truck size={16} />
                    Free delivery
                  </span>
                )}
                {lowStock && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-black text-xs font-medium">
                    Only {featured.stock_quantity} left
                  </span>
                )}
              </div>

              <span className="inline-flex items-center gap-1.5 mt-1 text-sm md:text-base font-medium">
                Shop this piece
                <ArrowRight size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ) : isLoading ? (
          <HeroSkeleton />
        ) : (
          <ListPlaceholder label="products" isError={isError} />
        )}
      </section>

      <CarouselWithSlideTracker items={rest} isLoading={isLoading} className="h-72 md:h-80">
        <ProductCard />
      </CarouselWithSlideTracker>

      <section className="px-4 md:px-5 flex flex-col gap-8 items-center">
        <div className="text-center">
          <p className="text-2xl md:text-4xl">Unique brands</p>
          <p className="font-display text-7xl xl:text-[120px] leading-none font-semibold tracking-tight text-brandLight dark:text-brandDark">
            One outfit
          </p>
        </div>

        <div className="w-full flex">
          {STRIP.map((photo, i) => (
            <div
              key={photo.src}
              className={`h-44 md:h-64 rounded-xl relative overflow-hidden w-full transition-transform duration-500 ease-out hover:rotate-0 hover:z-10 ${
                i % 2 === 0 ? "rotate-6" : "-rotate-6"
              }`}
            >
              <Image
                src={photo.src}
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                alt={photo.alt}
                className="object-cover object-top"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 md:px-5">
        <CatalogBrowser
          table="products"
          state={state}
          heading="All products"
          itemLabel="products"
          gridClassName={PRODUCT_GRID}
          renderItem={(product) => <ProductCard item={product} />}
          skeleton={PRODUCT_SKELETON}
        />
      </section>
    </main>
  );
}

export default function Shop() {
  // Launch mode: no catalog queries, just the shop's launch page.
  // The live shop reads its filters from the URL, which needs a Suspense
  // boundary for the build to prerender the page around it.
  return LAUNCH_MODE ? (
    <LaunchPage {...LAUNCH_PAGES.shop} />
  ) : (
    <Suspense
      fallback={
        <main className="mt-19 px-4 md:px-5">
          <HeroSkeleton />
        </main>
      }
    >
      <ShopLive />
    </Suspense>
  );
}
