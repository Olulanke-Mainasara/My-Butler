"use client";

import {
  getArticles,
  getBrands,
  getCollections,
  getEvents,
  getProducts,
} from "@/lib/fetches";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";

import Footer from "@/components/Custom-UI/Footer";
import ShopByCategory from "@/components/Custom-UI/Home-Page/ShopByCategory";
import PagesBentoSection from "@/components/Custom-UI/Home-Page/PagesBentoSection";
import TopStoriesSection from "@/components/Custom-UI/Home-Page/TopStoriesSection";
import AnticipatedEventsSection from "@/components/Custom-UI/Home-Page/AnticipatedEventsSection";
import FeaturedBrandsSection from "@/components/Custom-UI/Home-Page/FeaturedBrandsSection";
import DiverseCollectionsSection from "@/components/Custom-UI/Home-Page/DiverseCollectionsSection";
import HeroSection from "@/components/Custom-UI/Home-Page/HeroSection";
import NewArrivalsSection from "@/components/Custom-UI/Home-Page/NewArrivalsSection";
import { LAUNCH } from "@/components/Custom-UI/Home-Page/launch-content";
import { sectionState } from "@/lib/launch-state";

// Each section shows real items once it has at least this many; until then
// it shows its launch version rather than a sparse or half-empty layout.
const MIN_ITEMS = {
  hero: 1,
  products: 4,
  collections: 3,
  brands: 2,
  events: 1,
  news: 1,
};

export default function HomePage() {
  const collectionsQuery = useQuery(getCollections({ pageSize: 8 }));
  const eventsQuery = useQuery(getEvents({ pageSize: 4 }));
  const newsQuery = useQuery(getArticles({ pageSize: 4 }));
  const brandsQuery = useQuery(getBrands({ pageSize: 4 }));
  const productsQuery = useQuery(getProducts({ pageSize: 8 }));

  const collections = collectionsQuery.data ?? [];
  const events = eventsQuery.data ?? [];
  const news = newsQuery.data ?? [];
  const brands = brandsQuery.data ?? [];
  const products = productsQuery.data ?? [];

  const heroState = sectionState(collectionsQuery, MIN_ITEMS.hero);
  const launchIf = <K extends keyof typeof LAUNCH>(
    query: Parameters<typeof sectionState>[0],
    min: number,
    key: K,
  ) => (sectionState(query, min) === "launch" ? LAUNCH[key] : undefined);

  return (
    <>
      <div className="pb-5 space-y-16 md:space-y-20">
        <HeroSection collections={collections} state={heroState} />

        <ShopByCategory />

        <NewArrivalsSection
          products={products}
          isLoadingProducts={productsQuery.isLoading}
          launch={launchIf(productsQuery, MIN_ITEMS.products, "newArrivals")}
        />

        <DiverseCollectionsSection
          collections={collections}
          isLoadingCollections={collectionsQuery.isLoading}
          launch={launchIf(
            collectionsQuery,
            MIN_ITEMS.collections,
            "collections",
          )}
        />

        <FeaturedBrandsSection
          brands={brands}
          isLoadingBrands={brandsQuery.isLoading}
          launch={launchIf(brandsQuery, MIN_ITEMS.brands, "brands")}
        />

        <AnticipatedEventsSection
          events={events}
          isLoadingEvents={eventsQuery.isLoading}
          launch={launchIf(eventsQuery, MIN_ITEMS.events, "events")}
        />

        <PagesBentoSection />

        <TopStoriesSection
          news={news}
          isLoadingNews={newsQuery.isLoading}
          launch={launchIf(newsQuery, MIN_ITEMS.news, "stories")}
        />
      </div>
      <Footer />
    </>
  );
}
