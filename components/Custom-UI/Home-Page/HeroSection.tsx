import { useSyncExternalStore, useState } from "react";
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
} from "@/components/Shad-UI/carousel";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import { motion } from "framer-motion";
import { Collection } from "@/types/system-types/Collection";
import type { SectionState } from "@/lib/launch/state";
import { LaunchActions, type LaunchAction } from "./LaunchPanel";
import { LAUNCH } from "./launch-content";
import { buildItemSlugId } from "@/lib/utils";

const HERO_HEIGHT = "h-dvh min-h-[34rem] w-full";

type Slide = {
  image: StaticImageData | string;
  imageAlt: string;
  /** CSS object-position: keeps the subject in frame when a tall screen
   *  crops the sides of a wide photo. */
  imagePosition?: string;
  headline: string;
  body?: string | null;
  actions: LaunchAction[];
};

/**
 * One hero slide. The launch hero and every live collection slide use this
 * same layout, so the hero looks the same with or without items.
 */
function HeroSlide({ slide, first }: { slide: Slide; first: boolean }) {
  const Heading = first ? "h1" : "h2";
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Image
        src={slide.image}
        alt={slide.imageAlt}
        fill
        sizes="100vw"
        priority={first}
        className="object-cover"
        style={{ objectPosition: slide.imagePosition }}
      />
      {/* Shade rises from the bottom so the headline reads on the photo;
          the top stays dark enough for the navbar's white text. */}
      <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-black/35" />
      <div className="absolute bottom-12 left-5 right-5 md:bottom-16 md:left-12 flex max-w-3xl flex-col gap-5 text-left text-white">
        <Heading className="text-5xl md:text-7xl xl:text-8xl font-semibold leading-[0.95] tracking-tight animate-rise-in">
          {slide.headline}
        </Heading>
        {slide.body && (
          <p
            className="max-w-md text-lg text-neutral-200 line-clamp-3 animate-rise-in"
            style={{ animationDelay: "120ms" }}
          >
            {slide.body}
          </p>
        )}
        <div className="animate-rise-in" style={{ animationDelay: "220ms" }}>
          <LaunchActions actions={slide.actions} tone="photo" />
        </div>
      </div>
    </div>
  );
}

const ROUND =
  "flex size-10 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white transition-[background-color,transform,scale] duration-150 ease-out hover:bg-black/70 active:scale-90 disabled:opacity-40";

const HeroSection = ({
  collections,
  state,
}: {
  collections: Collection[];
  state: SectionState;
}) => {
  const [api, setApi] = useState<CarouselApi>();

  const current = useSyncExternalStore(
    (onStoreChange) => {
      if (!api) return () => {};
      api.on("select", onStoreChange);
      return () => {
        api.off("select", onStoreChange);
      };
    },
    () => (api ? api.selectedScrollSnap() : 0),
    () => 0, // server snapshot
  );

  if (state === "loading") {
    return <section aria-busy="true" className={`${HERO_HEIGHT} bg-neutral-900`} />;
  }

  if (state === "launch") {
    const { image, imageAlt, imagePosition, headline, body, actions } = LAUNCH.hero;
    return (
      <section className={`${HERO_HEIGHT} relative`}>
        <HeroSlide
          slide={{ image, imageAlt, imagePosition, headline: headline ?? "", body, actions }}
          first
        />
      </section>
    );
  }

  const slides: (Slide & { id: string })[] = collections.slice(0, 4).map((collection) => ({
    id: collection.id,
    image: collection.display_image || "/Photos/pages/collections-1.jpg",
    imageAlt: collection.name,
    headline: collection.name,
    body: collection.description,
    actions: [
      {
        label: "Visit collection",
        href: `/collections/${buildItemSlugId(collection.slug, collection.id)}`,
        variant: "default",
      },
      { label: "Ask Butler", href: "/butler", variant: "outline" },
    ],
  }));

  return (
    <section className={`${HERO_HEIGHT} relative overflow-hidden bg-neutral-900`}>
      <Carousel opts={{ align: "start", loop: slides.length > 1 }} setApi={setApi} className="h-full">
        <CarouselContent className="ml-0 h-full">
          {slides.map((slide, index) => (
            <CarouselItem key={slide.id} className="h-full pl-0">
              <HeroSlide slide={slide} first={index === 0} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {slides.length > 1 && (
        <div className="absolute right-5 bottom-12 md:right-12 md:bottom-16 flex items-center gap-4">
          <div className="hidden items-center gap-1.5 sm:flex">
            {slides.map((slide, index) => (
              <motion.button
                key={slide.id}
                type="button"
                aria-label={`Show ${slide.headline}`}
                aria-current={current === index}
                onClick={() => api?.scrollTo(index)}
                animate={{ width: current === index ? 22 : 8 }}
                className={`h-2 rounded-full transition-colors ${
                  current === index ? "bg-white" : "bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous" className={ROUND} onClick={() => api?.scrollPrev()}>
              <ArrowLeft className="size-4" />
            </button>
            <button type="button" aria-label="Next" className={ROUND} onClick={() => api?.scrollNext()}>
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default HeroSection;
