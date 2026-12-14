"use client";
import LaunchPage from "@/components/Custom-UI/Launch/LaunchPage";
import { LAUNCH_PAGES } from "@/components/Custom-UI/Launch/launch-pages";
import { LAUNCH_MODE } from "@/lib/launch/mode";
import BrandCard from "@/components/Custom-UI/Cards/BrandCard";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { ListPlaceholder } from "@/components/Custom-UI/Placeholders/ListPlaceholder";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { getPublicBrandsCount } from "@/lib/data/fetches";
import CatalogGrid from "@/components/Custom-UI/Catalog/CatalogGrid";

function BrandsHero() {
  return (
    <section className="px-4 md:px-5 pt-4 md:pt-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-10">
        <h1 className="text-5xl font-semibold leading-[0.9] tracking-[-0.04em] sm:text-6xl md:text-7xl xl:text-8xl">
          <span className="block animate-rise-in">One market,</span>
          <span className="block animate-rise-in" style={{ animationDelay: "90ms" }}>
            every lane.
          </span>
        </h1>
        <p
          className="max-w-sm text-neutral-600 animate-rise-in dark:text-neutral-400"
          style={{ animationDelay: "180ms" }}
        >
          Independent Nigerian brands, from streetwear to aso-oke to office-ready
          tailoring. No single aesthetic, no algorithm deciding for you.
        </p>
      </div>
    </section>
  );
}

function BrandsLive() {
  // The full directory loads in batches in the grid below. This cheap count
  // only tells a failed load apart from an empty directory in the placeholder.
  const { isError } = useQuery(getPublicBrandsCount());

  return (
    <main className="mt-16 flex flex-col h-full gap-12 md:gap-16">
      <BrandsHero />

      <section className="px-4 md:px-5 pb-4">
        <CatalogGrid
          table="brands"
          itemLabel="brands"
          gridClassName="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 md:gap-x-5"
          renderItem={(brand) => <BrandCard item={brand} />}
          skeleton={
            <LoadingSkeleton
              length={5}
              className="grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5"
            />
          }
          emptyState={<ListPlaceholder label="brands" isError={isError} />}
        />
      </section>
    </main>
  );
};
export default function Brands() {
  // Launch mode: no catalog queries, just the brands launch page.
  return LAUNCH_MODE ? <LaunchPage {...LAUNCH_PAGES.brands} /> : <BrandsLive />;
}
