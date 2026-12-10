import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowRight, Clock, MapPin, Wifi } from "lucide-react";
import { Event } from "@/types/system-types/Event";
import {
  buildItemSlugId,
  convertRawDateToReadableDate,
  convertRawDateToReadableTime,
} from "@/lib/utils";
import ProductImageFallback from "../Placeholders/ProductImageFallback";
import { DateChip } from "./EventCard";

/** A large event slide: the photo, with the details over a rising shade. */
export default function EventSliderCard({ item }: { item: Event }) {
  const href = `/events/${buildItemSlugId(item.slug, item.id)}`;

  return (
    <Link
      href={href}
      prefetch={false}
      className="group relative block h-full w-full overflow-hidden rounded-2xl bg-neutral-900 text-white"
    >
      {item.display_image ? (
        <Image
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          src={item.display_image}
          fill
          sizes="(max-width: 767px) 85vw, 45vw"
          alt={item.title}
        />
      ) : (
        <ProductImageFallback compact />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />

      <div className="absolute inset-0 flex flex-col justify-between p-5 md:p-7">
        <DateChip date={item.start_date} />

        <div className="flex flex-col gap-3">
          <p className="line-clamp-2 font-display text-3xl font-semibold leading-[1.05] tracking-tight md:line-clamp-3 md:text-4xl">
            {item.title}
          </p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-300">
            <span className="flex items-center gap-1.5">
              {item.is_virtual ? <Wifi className="size-4" /> : <MapPin className="size-4" />}
              {item.is_virtual ? "Online" : (item.location ?? "Location to be announced")}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-4" />
              {convertRawDateToReadableDate(item.start_date)} ·{" "}
              {convertRawDateToReadableTime(item.start_date)}
            </span>
          </p>
          <span className="mt-1 inline-flex h-10 w-fit items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium text-black">
            View event
            <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
