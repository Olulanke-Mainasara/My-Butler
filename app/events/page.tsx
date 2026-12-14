"use client";

import EventCard from "@/components/Custom-UI/Cards/EventCard";
import { getCatalogLead } from "@/lib/data/catalog";
import CatalogGrid from "@/components/Custom-UI/Catalog/CatalogGrid";
import Image from "next/image";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { ListPlaceholder } from "@/components/Custom-UI/Placeholders/ListPlaceholder";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/Shad-UI/carousel";
import EventSliderCard from "@/components/Custom-UI/Cards/EventSliderCard";
import LaunchPage from "@/components/Custom-UI/Launch/LaunchPage";
import { LAUNCH_PAGES } from "@/components/Custom-UI/Launch/launch-pages";
import { LAUNCH_MODE } from "@/lib/launch/mode";
import {
  FeaturedChip,
  HeroSkeleton,
  HERO_FRAME,
  HERO_SHADE,
} from "@/components/Custom-UI/Catalog/CatalogHero";
import { Link } from "next-view-transitions";
import { ArrowRight, CalendarDays, MapPin, Wifi } from "lucide-react";
import {
  buildItemSlugId,
  convertRawDateToReadableDate,
  convertRawDateToReadableTime,
} from "@/lib/utils";

const SCENES = [
  { src: "/Photos/pages/events-1.jpg", alt: "A young man in a grey kaftan with embroidered trim" },
  { src: "/Photos/pages/collections-2.jpg", alt: "A woman in a brown sequined gown and matching gele" },
  { src: "/Photos/pages/events-4.jpg", alt: "A man in a corduroy jacket, patterned tie and sunglasses" },
  { src: "/Photos/pages/shop-3.jpg", alt: "A woman in an olive gele and embellished dress" },
];

const ARROW = "hidden md:flex border-white/30 bg-black/50 text-white hover:bg-black/70 hover:text-white";

function EventsLive() {
  // The soonest events feed the featured slot and the carousel; every event
  // loads in batches in the grid at the end of the page.
  const { data: events, isLoading, isError } = useQuery(getCatalogLead("events"));
  const [featured, ...rest] = events ?? [];

  return (
    <main className="space-y-16 mt-19 pb-5">
      <section className="px-4 md:px-5">
        {featured ? (
          <Link
            href={`/events/${buildItemSlugId(featured.slug, featured.id)}`}
            prefetch={false}
            className={HERO_FRAME}
          >
            {featured.display_image ? (
              <Image
                src={featured.display_image}
                alt={featured.title}
                fill
                sizes="100vw"
                priority
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            ) : (
              <ProductImageFallback compact />
            )}
            <div className={HERO_SHADE} />

            <div className="absolute inset-x-0 bottom-0 p-6 md:p-10 xl:p-14 max-w-3xl flex flex-col gap-4 text-white">
              <FeaturedChip>Next up</FeaturedChip>
              <h1 className="text-4xl md:text-6xl xl:text-7xl font-semibold leading-[0.95] tracking-tight">
                {featured.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm md:text-base text-neutral-200">
                <span className="flex items-center gap-1.5">
                  <CalendarDays size={16} />
                  {convertRawDateToReadableDate(featured.start_date)} ·{" "}
                  {convertRawDateToReadableTime(featured.start_date)}
                </span>
                <span className="flex items-center gap-1.5">
                  {featured.is_virtual ? <Wifi size={16} /> : <MapPin size={16} />}
                  {featured.is_virtual ? "Online" : (featured.location ?? "Location to be announced")}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 mt-1 text-sm md:text-base font-medium">
                View event details
                <ArrowRight size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ) : isLoading ? (
          <HeroSkeleton />
        ) : (
          <ListPlaceholder label="events" isError={isError} />
        )}
      </section>

      {(isLoading || rest.length > 0) && (
        <section className="space-y-6">
          <h2 className="px-4 md:px-5 text-4xl md:text-5xl font-semibold tracking-tight">
            Coming up
          </h2>
          {isLoading ? (
            <div className="px-4 md:px-5">
              <LoadingSkeleton length={2} className="md:grid-cols-2 xl:grid-cols-2" height="h-[28rem]" />
            </div>
          ) : (
            <Carousel opts={{ align: "start" }} className="h-125 md:h-150">
              <CarouselContent className="h-full ml-0">
                {rest.slice(0, 8).map((event) => (
                  <CarouselItem
                    key={event.id}
                    className="h-full basis-[85%] md:basis-[40%] last:pr-4 md:first:pl-5 md:last:pr-5"
                  >
                    <EventSliderCard item={event} />
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className={`left-5 ${ARROW}`} />
              <CarouselNext className={`right-5 ${ARROW}`} />
            </Carousel>
          )}
        </section>
      )}

      <section className="px-4 md:px-5 flex flex-col gap-8 xl:flex-row xl:items-center">
        <div className="w-full xl:w-1/2 text-center xl:text-left">
          <p className="text-2xl md:text-4xl">Individual scenes, same</p>
          <p className="font-display text-7xl md:text-[120px] leading-none font-semibold tracking-tight text-brandLight dark:text-brandDark">
            confidence
          </p>
        </div>

        <div className="w-full xl:w-1/2 grid grid-cols-2 gap-2">
          {SCENES.map((photo, i) => (
            <div
              key={photo.src}
              className={`group relative overflow-hidden rounded-xl aspect-4/5 ${i % 2 === 1 ? "translate-y-6" : ""}`}
            >
              <Image
                src={photo.src}
                fill
                sizes="(max-width: 1280px) 50vw, 25vw"
                alt={photo.alt}
                className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6 px-4 md:px-5 pt-6">
        <CatalogGrid
          table="events"
          heading="All events"
          itemLabel="events"
          gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 xl:gap-6"
          renderItem={(event) => <EventCard item={event} />}
          skeleton={<LoadingSkeleton height="aspect-4/5 h-auto md:h-auto" />}
        />
      </section>
    </main>
  );
}

export default function Events() {
  // Launch mode: no catalog queries, just the events launch page.
  return LAUNCH_MODE ? <LaunchPage {...LAUNCH_PAGES.events} /> : <EventsLive />;
}
