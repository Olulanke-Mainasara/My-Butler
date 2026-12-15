"use client";

import ArticleCard from "@/components/Custom-UI/Cards/ArticleCard";
import CollectionCard from "@/components/Custom-UI/Cards/CollectionCard";
import EventCard from "@/components/Custom-UI/Cards/EventCard";
import ProductCard from "@/components/Custom-UI/Cards/ProductCard";
import BrandLoadingSkeleton from "@/components/Custom-UI/Skeletons/BrandLoadingSkeleton";
import { ItemUnavailable } from "@/components/Custom-UI/Placeholders/ItemUnavailable";
import { getBrand } from "@/lib/data/fetches";
import { normalizeAndFormatPhoneNumber, phoneHref, safeExternalUrl } from "@/lib/utils";
import {
  Globe,
  MapPin,
  Phone,
  ShoppingBag,
  Layers,
  Newspaper,
  CalendarDays,
} from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { supabase } from "@/lib/supabase/client";
import { Product } from "@/types/system-types/Product";
import { Collection } from "@/types/system-types/Collection";
import { Article } from "@/types/system-types/Article";
import { Event } from "@/types/system-types/Event";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Brand } from "@/types/system-types/Brand";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";

type SectionKey = "products" | "collections" | "articles" | "events";

// One grid, reused for whichever section is active. Takes the raw query
// result (undefined while loading, [] once loaded with nothing in it) so
// the two states render differently instead of collapsing into one.
const SectionGrid = <T,>({
  items,
  emptyLabel,
  renderCard,
}: {
  items: T[] | undefined;
  emptyLabel: string;
  renderCard: (item: T, index: number) => React.ReactNode;
}) => {
  if (items === undefined) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 xl:gap-8">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="aspect-4/5 rounded-xl bg-neutral-200 dark:bg-neutral-900 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed py-20 text-center text-neutral-500">
        {emptyLabel}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 md:gap-x-5 xl:gap-x-8">
      {items.slice(0, 12).map(renderCard)}
    </div>
  );
};

/** True once the element has scrolled up under the navbar (64px). */
function useScrolledPast(ref: React.RefObject<HTMLElement | null>) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < 64),
      { rootMargin: "-64px 0px 0px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  });
  return past;
}

/** Where the brand is, its site and its phone, as a quiet row. */
function BrandMeta({ brand }: { brand: Brand }) {
  const website = safeExternalUrl(brand.url);
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-neutral-600 dark:text-neutral-400 shrink-0">
      {brand.location && (
        <span className="flex items-center gap-1.5">
          <MapPin size={16} />
          {brand.location}
        </span>
      )}
      {website && (
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 transition-colors hover:text-current"
        >
          <Globe size={16} />
          <span className="truncate max-w-45">{website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
        </a>
      )}
      {brand.contact && (
        // A link so a tap on a phone starts the call.
        <a
          href={phoneHref(brand.contact) ?? undefined}
          className="flex items-center gap-1.5 transition-colors hover:text-current"
        >
          <Phone size={16} />
          {normalizeAndFormatPhoneNumber(brand.contact)}
        </a>
      )}
    </div>
  );
}

const BrandPage = () => {
  const pathname = usePathname();
  const brandId = pathname.split("/").pop() || "";
  const [activeSection, setActiveSection] = useState<SectionKey>("products");
  const identityRef = useRef<HTMLDivElement>(null);
  const compact = useScrolledPast(identityRef);

  const { data: brand, isError: brandError } = useQuery(
    getBrand(brandId || ""),
    { enabled: !!brandId },
  );

  const { data: products } = useQuery(
    supabase
      .from("products")
      .select("*")
      .eq("brand_id", brandId || ""),
    { enabled: !!brandId },
  );

  const { data: collections } = useQuery(
    supabase
      .from("collections")
      .select("*")
      .eq("brand_id", brandId || ""),
    { enabled: !!brandId },
  );

  const { data: articles } = useQuery(
    supabase
      .from("news")
      .select("*")
      .eq("brand_id", brandId || ""),
    { enabled: !!brandId },
  );

  const { data: events } = useQuery(
    supabase
      .from("events")
      .select("*")
      .eq("brand_id", brandId || ""),
    { enabled: !!brandId },
  );

  // A brand that's pending, rejected, or doesn't exist comes back as an
  // error (RLS hides it), which previously left the skeleton up forever.
  if (!brandId || brandError) {
    return (
      <ItemUnavailable
        title="This brand isn't available"
        backHref="/brands"
        backLabel="Back to brands"
      />
    );
  }

  const sections: {
    key: SectionKey;
    label: string;
    icon: React.ElementType;
    count: number | undefined;
  }[] = [
    {
      key: "products",
      label: "Products",
      icon: ShoppingBag,
      count: products?.length,
    },
    {
      key: "collections",
      label: "Collections",
      icon: Layers,
      count: collections?.length,
    },
    {
      key: "articles",
      label: "Stories",
      icon: Newspaper,
      count: articles?.length,
    },
    {
      key: "events",
      label: "Events",
      icon: CalendarDays,
      count: events?.length,
    },
  ];

  const active = sections.find((s) => s.key === activeSection);

  return (
    <div className="pt-16 pb-16">
      {!brand ? (
        <BrandLoadingSkeleton />
      ) : (
        <>
          {/* Banner */}
          <div className="px-4 pt-3 md:px-5">
            <div className="relative h-40 overflow-hidden rounded-2xl bg-neutral-100 sm:h-56 md:h-72 xl:h-80 dark:bg-neutral-900">
              {brand.banner_image ? (
                <Image
                  src={brand.banner_image}
                  alt={`${brand.name} banner`}
                  fill
                  priority
                  sizes="100vw"
                  className="object-cover animate-[rise-in_600ms_cubic-bezier(0.23,1,0.32,1)_both]"
                />
              ) : (
                <ProductImageFallback compact />
              )}
            </div>
          </div>

          {/* Identity. When it scrolls away, a compact copy appears in the
              sticky bar below so the brand is always named on screen. */}
          <div ref={identityRef} className="px-4 md:px-10">
            <div className="-mt-12 md:-mt-16 relative z-10 inline-block">
              <UserAvatar
                src={brand.profile_picture}
                name={brand.name}
                kind="brand"
                size={112}
                priority
                className="ring-4 ring-lightBackground dark:ring-darkBackground"
              />
            </div>

            <div className="mt-4 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl space-y-3">
                <h1 className="text-4xl font-semibold leading-none tracking-tight md:text-6xl">
                  {brand.name}
                </h1>
                {brand.description && (
                  <p className="text-neutral-600 md:text-lg dark:text-neutral-400">
                    {brand.description}
                  </p>
                )}
              </div>
              <BrandMeta brand={brand} />
            </div>
          </div>
        </>
      )}

      {/* Sticky bar: brand (once scrolled) + section tabs. */}
      <div className="sticky top-16 z-30 mt-8 border-b bg-lightBackground dark:bg-darkBackground">
        <div className="flex items-center gap-4 px-4 py-3 md:px-10">
          <div
            aria-hidden={!compact}
            className={`hidden min-w-0 items-center gap-3 transition-[opacity,transform,translate,max-width] duration-300 ease-out md:flex ${
              compact
                ? "max-w-md translate-y-0 opacity-100"
                : "pointer-events-none max-w-0 -translate-y-1 opacity-0"
            }`}
          >
            {brand && (
              <>
                <UserAvatar src={brand.profile_picture} name={brand.name} kind="brand" size={36} />
                <div className="min-w-0 leading-tight">
                  <p className="truncate font-semibold">{brand.name}</p>
                  <p className="truncate text-xs text-neutral-500">
                    {[brand.location, brand.url?.replace(/^https?:\/\//, "")]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="mx-1 h-8 w-px shrink-0 bg-neutral-200 dark:bg-neutral-800" />
              </>
            )}
          </div>

          <nav
            aria-label="Brand sections"
            className="-mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto px-1 scrollbar-none"
          >
            {sections.map(({ key, label, icon: Icon, count }) => {
              const isActive = activeSection === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setActiveSection(key);
                    if (compact) {
                      identityRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
                    }
                  }}
                  className={`relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm transition-colors duration-200 ${
                    isActive ? "text-white dark:text-black" : "text-neutral-600 hover:text-current dark:text-neutral-400"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="brand-section-pill"
                      transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
                      className="absolute inset-0 rounded-full bg-black dark:bg-white"
                    />
                  )}
                  <Icon size={15} className="relative" />
                  <span className="relative">{label}</span>
                  {count !== undefined && (
                    <span className="relative text-xs opacity-60 tabular-nums">{count}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="px-4 pt-8 md:px-10">
        <h2 className="sr-only">{active?.label}</h2>
        <div key={activeSection} className="animate-rise-in">
          {activeSection === "products" && (
            <SectionGrid
              items={products as Product[] | undefined}
              emptyLabel="No products yet."
              renderCard={(product) => <ProductCard item={product} key={product.id} />}
            />
          )}
          {activeSection === "collections" && (
            <SectionGrid
              items={collections as Collection[] | undefined}
              emptyLabel="No collections yet."
              renderCard={(collection) => (
                <CollectionCard item={collection} key={collection.id} />
              )}
            />
          )}
          {activeSection === "articles" && (
            <SectionGrid
              items={articles as Article[] | undefined}
              emptyLabel="No stories yet."
              renderCard={(article) => <ArticleCard item={article} key={article.id} />}
            />
          )}
          {activeSection === "events" && (
            <SectionGrid
              items={events as Event[] | undefined}
              emptyLabel="No events yet."
              renderCard={(event) => <EventCard item={event} key={event.id} />}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default BrandPage;
