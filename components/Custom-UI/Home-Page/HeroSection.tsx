import { useSyncExternalStore, useState } from "react";
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/Shad-UI/carousel";
import { Link } from "next-view-transitions";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/Shad-UI/button";
import Image from "next/image";
import { motion } from "framer-motion";
import { Collection } from "@/types/system-types/Collection";
import type { SectionState } from "@/lib/launch-state";
import { LaunchActions } from "./LaunchPanel";
import { LAUNCH } from "./launch-content";

const HERO_HEIGHT = "mt-16 h-[calc(100dvh-4rem)] w-full";

// Shown until there's at least one real collection to feature.
const HeroLaunchSlide = () => {
  const { image, imageAlt, headline, body, actions } = LAUNCH.hero;
  return (
    <section className={`${HERO_HEIGHT} relative overflow-hidden`}>
      <Image
        src={image}
        alt={imageAlt}
        fill
        sizes="100vw"
        priority
        className="object-cover"
      />
      <div className="absolute inset-0 bg-black/55" />
      <div className="absolute bottom-16 left-8 right-8 md:left-12 flex max-w-xl flex-col gap-4 text-left text-white">
        <h1 className="text-4xl md:text-7xl font-semibold tracking-tight">
          {headline}
        </h1>
        <p className="max-w-sm text-neutral-200">{body}</p>
        <LaunchActions actions={actions} tone="photo" />
      </div>
    </section>
  );
};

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
    () => (api ? api.selectedScrollSnap() + 1 : 0),
    () => 0, // server snapshot
  );

  if (state === "loading") {
    return (
      <section
        aria-busy="true"
        className={`${HERO_HEIGHT} bg-neutral-200 dark:bg-neutral-900`}
      />
    );
  }
  if (state === "launch") return <HeroLaunchSlide />;

  const collectionsToDisplay = collections.slice(0, 4);

  return (
    <section className={`${HERO_HEIGHT} bg-white relative overflow-hidden`}>
      <Carousel opts={{ align: "start" }} setApi={setApi} className="h-full">
        <CarouselContent className="ml-0 h-full">
          {collectionsToDisplay.map((collection) => (
              <CarouselItem key={collection.id} className="h-full pl-0">
                <div className="relative h-full w-full overflow-hidden">
                  <Image
                    src={collection.display_image || "/placeholder.svg"}
                    alt={collection.name}
                    fill
                    sizes="100vw"
                    priority
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-16 left-8 md:left-12 flex max-w-xl flex-col justify-end text-left text-white">
                    <p className="text-4xl md:text-7xl font-semibold">
                      {collection.name}
                    </p>
                    <p className="mt-3 max-w-sm text-neutral-200 line-clamp-2">
                      {collection.description}
                    </p>
                    <Link
                      href={`/collections/${collection.id}`}
                      className="w-fit"
                    >
                      <Button className="mt-6 bg-white text-black hover:bg-neutral-300">
                        Visit collection <ArrowRight className="size-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CarouselItem>
          ))}
        </CarouselContent>
        <div className="text-center w-full flex gap-1 items-center justify-center h-8 absolute bottom-6">
          {Array.from({ length: collectionsToDisplay.length }).map(
            (_, index) => (
              <motion.div
                key={index}
                animate={{ width: current === index + 1 ? 20 : 8 }}
                className={`h-2 rounded-full transition-colors ${
                  current === index + 1 ? "bg-brandDark" : "bg-white/40"
                }`}
              ></motion.div>
            ),
          )}
        </div>
        <CarouselPrevious className="left-5 hidden md:flex border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white" />
        <CarouselNext className="right-5 border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white hidden md:flex" />
      </Carousel>
    </section>
  );
};

export default HeroSection;
