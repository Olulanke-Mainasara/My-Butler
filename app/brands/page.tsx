"use client";
import LaunchPage from "@/components/Custom-UI/Launch/LaunchPage";
import { LAUNCH_PAGES } from "@/components/Custom-UI/Launch/launch-pages";
import { LAUNCH_MODE } from "@/lib/launch/mode";
import BrandCard from "@/components/Custom-UI/Cards/BrandCard";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { ListPlaceholder } from "@/components/Custom-UI/Placeholders/ListPlaceholder";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { getPublicBrandsCount } from "@/lib/data/fetches";
import { getCatalogLead } from "@/lib/data/catalog";
import CatalogGrid from "@/components/Custom-UI/Catalog/CatalogGrid";
import Image from "next/image";
import { Link } from "next-view-transitions";

function BrandsLive() {
  // The newest brands feed the hero thumbnails; the full directory loads in
  // batches in the grid below. The count is exact so it only includes brands
  // the visitor can actually see.
  const { data: brands, isLoading, isError } = useQuery(
    getCatalogLead("brands", 3),
  );
  const { count } = useQuery(getPublicBrandsCount());

  const heroBrands = brands ?? [];
  const brandCount = count ?? 0;

  const TextPanel = (
    <div className="rounded-2xl bg-darkBackground dark:bg-lightBackground text-white dark:text-black p-6 md:p-8 flex flex-col justify-center gap-3 md:col-span-2 md:row-span-2">
      <span className="text-sm opacity-60">The directory</span>
      <h1 className="text-4xl md:text-5xl xl:text-6xl font-semibold leading-[0.95] tracking-tight">
        One market,
        <br />
        every lane.
      </h1>
      <p className="text-sm md:text-base opacity-80 max-w-sm">
        {brandCount > 0
          ? `${brandCount} independent Nigerian brands, from streetwear to aso-oke to office-ready tailoring. No single aesthetic, no algorithm deciding for you.`
          : "Independent Nigerian brands, from streetwear to aso-oke to office-ready tailoring. No single aesthetic, no algorithm deciding for you."}
      </p>
    </div>
  );

  return (
    <main className="mt-19 flex flex-col h-full gap-4 md:gap-5">
      <section className="px-4 md:px-5">
        {heroBrands.length > 0 ? (
          <>
            {/* Mobile: text panel, then a row of thumbnails underneath */}
            <div className="flex flex-col gap-3 md:hidden">
              {TextPanel}
              <div className="grid grid-cols-3 gap-3 h-28">
                {heroBrands.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/brands/${brand.id}`}
                    prefetch={false}
                    className="relative rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-900"
                  >
                    <Image
                      src={
                        brand.banner_image ??
                        brand.profile_picture ??
                        "/Photos/home/tile-brands.jpg"
                      }
                      alt={brand.name}
                      fill
                      sizes="33vw"
                      className="object-cover"
                    />
                  </Link>
                ))}
              </div>
            </div>

            <div className="hidden md:grid md:grid-cols-4 md:grid-rows-2 gap-4 h-72 md:h-96 xl:h-128 rounded-2xl">
              {TextPanel}

              {heroBrands[0] && (
                <Link
                  href={`/brands/${heroBrands[0].id}`}
                  prefetch={false}
                  className="group relative row-start-1 col-start-3 col-span-2 rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-900"
                >
                  <Image
                    src={
                      heroBrands[0].banner_image ??
                      heroBrands[0].profile_picture ??
                      "/Photos/home/tile-brands.jpg"
                    }
                    alt={heroBrands[0].name}
                    fill
                    sizes="50vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </Link>
              )}

              {heroBrands[1] && (
                <Link
                  href={`/brands/${heroBrands[1].id}`}
                  prefetch={false}
                  className="group relative row-start-2 col-start-3 rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-900"
                >
                  <Image
                    src={
                      heroBrands[1].banner_image ??
                      heroBrands[1].profile_picture ??
                      "/Photos/home/tile-brands.jpg"
                    }
                    alt={heroBrands[1].name}
                    fill
                    sizes="25vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </Link>
              )}

              {heroBrands[2] && (
                <Link
                  href={`/brands/${heroBrands[2].id}`}
                  prefetch={false}
                  className="group relative row-start-2 col-start-4 rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-900"
                >
                  <Image
                    src={
                      heroBrands[2].banner_image ??
                      heroBrands[2].profile_picture ??
                      "/Photos/home/tile-brands.jpg"
                    }
                    alt={heroBrands[2].name}
                    fill
                    sizes="25vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </Link>
              )}
            </div>
          </>
        ) : isLoading ? (
          <div className="w-full h-72 md:h-96 xl:h-128 rounded-2xl bg-neutral-200 dark:bg-neutral-900 animate-pulse" />
        ) : (
          TextPanel
        )}
      </section>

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
