"use client";

import React from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import {
  ArrowUpRight,
  CalendarDays,
  Car,
  Clock,
  Link2,
  MapPin,
  Mic2,
  Store,
  Ticket,
  Users,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { usePathname } from "next/navigation";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Button } from "@/components/Shad-UI/button";
import {
  cn,
  convertRawDateToReadableTime,
  convertRawPriceToReadablePrice,
  getItemId,
  safeExternalUrl,
} from "@/lib/utils";
import { getBrandsByIds, getEvent } from "@/lib/data/fetches";
import { ItemUnavailable } from "@/components/Custom-UI/Placeholders/ItemUnavailable";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import { EventSkeleton } from "@/components/Custom-UI/Skeletons/EventSkeleton";
import AddToBookmarks from "@/components/Custom-UI/Buttons/AddToBookmarks";
import { DateChip } from "@/components/Custom-UI/Cards/EventCard";

/** Share sheet where there is one; otherwise copy the link. */
async function shareEvent(title: string) {
  const url = window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch {
    // Closing the share sheet rejects; nothing to tell the visitor.
  }
}

export default function EventPage() {
  const pathname = usePathname();
  const eventId = getItemId(pathname.split("/").pop() || "");

  const { data: event, isError } = useQuery(getEvent(eventId || ""), {
    enabled: !!eventId,
  });
  const { data: brands } = useQuery(getBrandsByIds([event?.brand_id ?? ""]), {
    enabled: !!event?.brand_id,
  });

  // isError has to be checked before !event: a failed query leaves event
  // undefined, so checking !event first would show "Loading" forever.
  if (!eventId || isError) {
    return (
      <ItemUnavailable
        title="This event isn't available"
        backHref="/events"
        backLabel="Back to events"
      />
    );
  }

  if (!event) return <EventSkeleton />;

  const start = new Date(event.start_date);
  const end = event.end_date ? new Date(event.end_date) : null;
  const past = (end ?? start) < new Date();
  const host = brands?.[0];
  const free = !event.admission_price;
  const ticketsUrl = safeExternalUrl(event.tickets_url);

  const details = [
    {
      icon: CalendarDays,
      label: "When",
      value: start.toLocaleDateString("en-NG", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      sub: end
        ? `${convertRawDateToReadableTime(event.start_date)} to ${convertRawDateToReadableTime(event.end_date!)}`
        : convertRawDateToReadableTime(event.start_date),
    },
    {
      icon: event.is_virtual ? Wifi : MapPin,
      label: "Where",
      value: event.is_virtual ? "Online" : (event.location ?? "Location to be announced"),
      sub: event.is_virtual ? "The link comes with your ticket" : undefined,
    },
    {
      icon: Ticket,
      label: "Admission",
      value: free ? "Free" : convertRawPriceToReadablePrice(event.admission_price!),
      sub: event.registration_basis ?? undefined,
    },
    event.duration_hours
      ? { icon: Clock, label: "Duration", value: `${event.duration_hours} hours` }
      : null,
    event.capacity
      ? { icon: Users, label: "Capacity", value: `Up to ${event.capacity} guests` }
      : null,
    event.exhibitor_count
      ? { icon: Store, label: "Exhibitors", value: `${event.exhibitor_count} brands` }
      : null,
    !event.is_virtual && event.parking_available != null
      ? {
          icon: Car,
          label: "Parking",
          value: event.parking_available ? "Parking on site" : "No parking on site",
        }
      : null,
  ].filter((d): d is NonNullable<typeof d> => d !== null);

  return (
    <div className="px-4 pt-20 pb-16 md:px-5">
      {/* Hero */}
      <section className="relative h-[70dvh] min-h-[28rem] overflow-hidden rounded-2xl bg-neutral-900">
        {event.display_image ? (
          <Image
            src={event.display_image}
            alt={event.title}
            fill
            priority
            sizes="100vw"
            className={cn("object-cover", past && "grayscale")}
          />
        ) : (
          <ProductImageFallback compact />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/35 to-black/5" />

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-5 p-6 text-white md:p-12">
          <div className="flex items-center gap-3 animate-rise-in">
            <DateChip date={event.start_date} />
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-black">
              {past ? "This event has ended" : event.is_virtual ? "Online event" : "In person"}
            </span>
          </div>
          <h1
            className="max-w-4xl text-5xl font-semibold leading-[0.95] tracking-tight md:text-7xl animate-rise-in"
            style={{ animationDelay: "100ms" }}
          >
            {event.title}
          </h1>
          {host && (
            <p className="text-neutral-300 animate-rise-in" style={{ animationDelay: "180ms" }}>
              Hosted by{" "}
              <Link href={`/brands/${host.id}`} className="text-white underline-offset-4 hover:underline">
                {host.name}
              </Link>
            </p>
          )}
        </div>
      </section>

      <div className="mx-auto mt-10 grid max-w-6xl gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
        {/* About */}
        <div className="space-y-12">
          {event.description && (
            <section className="space-y-4">
              <h2 className="text-3xl font-semibold tracking-tight">About this event</h2>
              <p className="whitespace-pre-line text-lg leading-relaxed text-neutral-700 dark:text-neutral-300">
                {event.description}
              </p>
            </section>
          )}

          {event.what_to_expect?.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-3xl font-semibold tracking-tight">What to expect</h2>
              <ol className="divide-y border-y">
                {event.what_to_expect.map((item, i) => (
                  <li key={item} className="flex gap-5 py-4">
                    <span className="text-sm text-brandLight tabular-nums dark:text-brandDark">
                      0{i + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {(event.speakers || event.featured_speakers_description) && (
            <section className="space-y-4">
              <h2 className="text-3xl font-semibold tracking-tight">Speakers</h2>
              {event.speakers && (
                <p className="flex items-start gap-2 font-medium">
                  <Mic2 className="mt-1 size-4 shrink-0 text-brandLight dark:text-brandDark" />
                  {event.speakers}
                </p>
              )}
              {event.featured_speakers_description && (
                <p className="leading-relaxed text-neutral-700 dark:text-neutral-300">
                  {event.featured_speakers_description}
                </p>
              )}
            </section>
          )}
        </div>

        {/* Details and actions */}
        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border p-6">
            <dl className="space-y-5">
              {details.map(({ icon: Icon, label, value, sub }) => (
                <div key={label} className="flex gap-4">
                  <Icon className="mt-0.5 size-5 shrink-0 text-brandLight dark:text-brandDark" />
                  <div>
                    <dt className="text-sm text-neutral-500">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                    {sub && <dd className="text-sm text-neutral-500">{sub}</dd>}
                  </div>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex gap-2">
            {ticketsUrl && !past ? (
              <Button size="lg" className="group h-12 flex-1 rounded-full text-base" asChild>
                <a href={ticketsUrl} target="_blank" rel="noopener noreferrer">
                  {free ? "Reserve a spot" : "Get tickets"}
                  <ArrowUpRight className="size-4 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </Button>
            ) : (
              <p className="flex h-12 flex-1 items-center justify-center rounded-full bg-neutral-100 px-4 text-sm text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">
                {past ? "This event has ended" : free ? "No ticket needed" : "Tickets coming soon"}
              </p>
            )}
            <Button
              variant="outline"
              size="icon"
              aria-label="Share this event"
              onClick={() => shareEvent(event.title)}
              className="size-12 rounded-full bg-transparent transition-transform active:scale-90 dark:bg-transparent"
            >
              <Link2 className="size-5" />
            </Button>
            <AddToBookmarks item={event} targetType="event" />
          </div>
        </aside>
      </div>
    </div>
  );
}
