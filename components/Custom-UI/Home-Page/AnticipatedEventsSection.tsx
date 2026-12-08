import { Button } from "@/components/Shad-UI/button";
import Link from "next/link";
import LaunchPanel, { type LaunchContent } from "./LaunchPanel";
import LoadingSkeleton from "../Skeletons/LoadingSkeleton";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "../../Shad-UI/carousel";
import EventSliderCard from "../Cards/EventSliderCard";
import { Event } from "@/types/system-types/Event";

const AnticipatedEventsSection = ({
  events,
  isLoadingEvents,
  launch,
}: {
  events: Event[];
  isLoadingEvents: boolean;
  launch?: LaunchContent;
}) => {
  return (
    <section className="flex flex-col gap-8 dark:text-white">
      <div className="flex items-center justify-center gap-5 px-4 md:px-5">
        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tighter">
          Anticipated Events.
        </h2>
        {launch ? null : (
          <Button variant="outline" asChild>
            <Link href="/events">View More</Link>
          </Button>
        )}
      </div>

      {isLoadingEvents ? (
        <LoadingSkeleton
          length={2}
          height="h-[500px] md:h-[600px]"
          className="md:grid-cols-2 xl:grid-cols-2 px-4 md:px-5"
        />
      ) : launch ? (
        <div className="px-4 md:px-5">
          <LaunchPanel {...launch} />
        </div>
      ) : (
        <Carousel opts={{ align: "start" }} className="h-125 md:h-150">
          <CarouselContent className="h-full ml-0">
            {events.slice(0, 8).map((event) => (
              <CarouselItem
                key={event.id}
                className="h-full basis-[85%] md:basis-[40%] last:pr-4 md:first:pl-5 md:last:pr-5"
              >
                <EventSliderCard item={event} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden md:flex left-5 border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white" />
          <CarouselNext className="hidden md:flex right-5 border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white" />
        </Carousel>
      )}
    </section>
  );
};

export default AnticipatedEventsSection;
