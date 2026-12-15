import Image from "next/image";
import { Event } from "@/types/system-types/Event";
import { Link } from "next-view-transitions";
import {
  buildItemSlugId,
  cn,
  convertRawDateToReadableTime,
} from "@/lib/utils";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Clock, MapPin, Wifi } from "lucide-react";
import ProductImageFallback from "../Placeholders/ProductImageFallback";

/** "Dec" over "12": a calendar chip for the corner of an event photo. */
export function DateChip({ date, className }: { date: string; className?: string }) {
  const d = new Date(date);
  return (
    <div
      className={cn(
        "flex w-12 flex-col items-center rounded-lg bg-white py-1.5 leading-none text-black shadow-sm",
        className,
      )}
    >
      <span className="text-[11px] font-medium text-neutral-500">
        {d.toLocaleDateString("en-US", { month: "short" })}
      </span>
      <span className="mt-0.5 font-display text-lg font-semibold">{d.getDate()}</span>
    </div>
  );
}

/**
 * An event as a full photo card: the date in the corner, then the title
 * and where and when over a shade rising from the bottom.
 */
export default function EventCard({
  item,
  form,
}: {
  item?: Event;
  form?: "static" | "carousel";
}) {
  const pathname = usePathname();

  if (!item) return null;

  const href = pathname.startsWith("/brand-dashboard")
    ? `/brand-dashboard/events/${buildItemSlugId(item.slug, item.id)}`
    : `/events/${buildItemSlugId(item.slug, item.id)}`;
  const past = new Date(item.end_date ?? item.start_date) < new Date();

  return (
    <Link
      href={href}
      prefetch={false}
      className={cn(
        "group relative block overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900",
        form === "carousel" ? "h-full" : "aspect-4/5",
      )}
    >
      {item.display_image ? (
        <Image
          src={item.display_image}
          alt={item.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 25vw"
          className={cn(
            "object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]",
            past && "grayscale",
          )}
        />
      ) : (
        <ProductImageFallback compact />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />

      <div className="absolute inset-x-3 top-3 flex items-start justify-between">
        <DateChip date={item.start_date} />
        {past && (
          <span className="rounded-full bg-black/70 px-2.5 py-1 text-xs text-white">Ended</span>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 space-y-2 p-5 text-white">
        <p className="line-clamp-2 font-display text-2xl font-semibold leading-tight tracking-tight">
          {item.title}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-300">
          <span className="flex min-w-0 items-center gap-1.5">
            {item.is_virtual ? (
              <Wifi className="size-3.5 shrink-0" />
            ) : (
              <MapPin className="size-3.5 shrink-0" />
            )}
            <span className="truncate">
              {item.is_virtual ? "Online" : (item.location ?? "Location to be announced")}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="size-3.5 shrink-0" />
            {convertRawDateToReadableTime(item.start_date)}
          </span>
        </div>
      </div>
      <ArrowUpRight className="absolute right-4 bottom-5 size-5 text-white opacity-0 transition-[opacity,transform,translate] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
    </Link>
  );
}
