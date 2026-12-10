import React, { ReactElement } from "react";
import { cn } from "@/lib/utils";
import {
  Carousel,
  CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/Shad-UI/carousel";
import { motion } from "framer-motion";
import LoadingSkeleton from "../Skeletons/LoadingSkeleton";

const CarouselWithSlideTracker = ({
  items,
  isLoading = false,
  className,
  children,
}: {
  items: object[];
  // Callers pass [] both while loading and when there's genuinely nothing,
  // so the skeleton needs to be driven by this rather than items.length.
  isLoading?: boolean;
  className?: string;
  children: ReactElement<{ item: object; form: "static" | "carousel" }>;
}) => {
  const [api, setApi] = React.useState<CarouselApi>();

  // The selected slide (1-based; 0 before the carousel mounts), read
  // straight from the carousel API instead of mirrored into state.
  const current = React.useSyncExternalStore(
    (onStoreChange) => {
      if (!api) return () => {};
      api.on("select", onStoreChange);
      return () => {
        api.off("select", onStoreChange);
      };
    },
    () => (api ? api.selectedScrollSnap() + 1 : 0),
    () => 0,
  );

  // Nothing to show once loaded: render nothing rather than a fixed-height
  // empty band. The page decides where to explain that the list is empty.
  if (!isLoading && items.length === 0) return null;

  return (
    <section className={cn("w-full h-60 px-4 md:px-5", className)}>
      {isLoading ? (
        <LoadingSkeleton length={1} className="md:grid-cols-1 xl:grid-cols-1" />
      ) : (
        <Carousel
          opts={{ align: "center" }}
          setApi={setApi}
          className="h-full xl:pr-0"
        >
          <CarouselContent className="h-full -ml-4 md:-ml-5 xl:-ml-8">
            {items.map((item, index) => {
              const form = "carousel"; // Initialize the 'form' variable
              return (
                <CarouselItem
                  key={index}
                  className="md:basis-1/2 lg:basis-1/3 h-full pl-4 md:pl-5 xl:pl-8"
                >
                  {React.cloneElement(children, { item, form })}
                </CarouselItem>
              );
            })}
          </CarouselContent>
          <CarouselPrevious className="left-5 disabled:hidden hidden xl:flex" />
          <CarouselNext className="right-5 disabled:hidden hidden xl:flex" />
          <div className="text-center w-full flex gap-1 items-center justify-center h-8">
            {Array.from({ length: items.length }).map((_, index) => (
              <motion.div
                key={index}
                animate={{ width: current === index + 1 ? 20 : 8 }}
                className={`h-2 rounded-full transition-colors ${
                  current === index + 1
                    ? "bg-brandLight dark:bg-brandDark"
                    : "bg-neutral-300 dark:bg-neutral-700"
                }`}
              ></motion.div>
            ))}
          </div>
        </Carousel>
      )}
    </section>
  );
};

export default CarouselWithSlideTracker;
