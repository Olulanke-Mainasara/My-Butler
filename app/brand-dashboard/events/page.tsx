"use client";

import { useState } from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { Globe, MapPin, PartyPopper, Plus } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { Button } from "@/components/Shad-UI/button";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import {
  EmptyState,
  PageHeader,
  Pill,
  RowsSkeleton,
  SegmentedTabs,
  naira,
} from "@/components/Custom-UI/Dashboard/kit";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { getEvents } from "@/lib/data/fetches";
import { buildItemSlugId } from "@/lib/utils";

type Tab = "upcoming" | "past";

export default function Events() {
  const brand = useBrandProfile();
  const brandId = brand?.id ?? "";
  const [tab, setTab] = useState<Tab>("upcoming");
  const [now] = useState(() => Date.now());

  const { data: events, isLoading } = useQuery(getEvents().eq("brand_id", brandId), {
    enabled: !!brandId,
  });

  // An event is past once it has ended (or started, when it has no end).
  const isPast = (e: { start_date: string; end_date: string | null }) =>
    new Date(e.end_date ?? e.start_date).getTime() < now;
  const upcoming = (events ?? []).filter((e) => !isPast(e));
  const past = (events ?? []).filter(isPast).reverse();
  const shown = tab === "upcoming" ? upcoming : past;
  const next = upcoming[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Events."
        aside={
          events
            ? next
              ? `Next up: ${next.title}, ${new Date(next.start_date).toLocaleDateString("en-NG", { day: "numeric", month: "long" })}.`
              : "Nothing coming up."
            : null
        }
        description="Pop-ups, trunk shows, launches and fittings. They're listed on the Events page and in shoppers' calendars."
        actions={
          <Button asChild className="rounded-full">
            <Link href="/brand-dashboard/events/new">
              <Plus /> Post an event
            </Link>
          </Button>
        }
      />

      {isLoading || !brand ? (
        <RowsSkeleton rows={3} />
      ) : (events ?? []).length === 0 ? (
        <EmptyState
          icon={PartyPopper}
          title="No events yet"
          action={
            <Button asChild className="rounded-full">
              <Link href="/brand-dashboard/events/new">
                <Plus /> Post your first event
              </Link>
            </Button>
          }
        >
          Hosting a pop-up or a launch? Post it and shoppers can add it to their calendar.
        </EmptyState>
      ) : (
        <>
          <SegmentedTabs
            label="When"
            value={tab}
            onChange={setTab}
            options={[
              { value: "upcoming", label: "Upcoming", count: upcoming.length },
              { value: "past", label: "Past", count: past.length },
            ]}
          />
          {shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed py-12 text-center text-neutral-500">
              {tab === "upcoming" ? "Nothing coming up. Post your next one." : "No past events."}
            </p>
          ) : (
            <ul className="space-y-3">
              {shown.map((event) => {
                const start = new Date(event.start_date);
                return (
                  <li key={event.id}>
                    <Link
                      href={`/brand-dashboard/events/${buildItemSlugId(event.slug, event.id)}`}
                      className="group flex items-stretch gap-4 rounded-2xl border bg-lightSurface p-3 transition-colors hover:border-neutral-400 md:gap-5 md:p-4 dark:bg-darkSurface dark:hover:border-neutral-600"
                    >
                      <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-black text-white md:w-20 dark:bg-white dark:text-black">
                        <span className="text-xs font-medium opacity-70">
                          {start.toLocaleDateString("en-NG", { month: "short" })}
                        </span>
                        <span className="text-3xl leading-none font-semibold tracking-tight md:text-4xl">
                          {start.getDate()}
                        </span>
                        <span className="text-xs opacity-70">
                          {start.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5 py-1">
                        <p className="truncate text-lg font-semibold tracking-tight group-hover:underline group-hover:underline-offset-4">
                          {event.title}
                        </p>
                        <p className="flex items-center gap-1.5 truncate text-sm text-neutral-500">
                          {event.is_virtual ? (
                            <>
                              <Globe className="size-3.5 shrink-0" /> Online
                            </>
                          ) : (
                            <>
                              <MapPin className="size-3.5 shrink-0" /> {event.location || "Venue to be announced"}
                            </>
                          )}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          <Pill tone={tab === "upcoming" ? "info" : "neutral"}>
                            {event.admission_price ? naira(event.admission_price) : "Free entry"}
                          </Pill>
                          <Pill>{event.capacity} places</Pill>
                        </div>
                      </div>
                      <div className="relative hidden aspect-video w-44 shrink-0 overflow-hidden rounded-xl bg-neutral-200 sm:block dark:bg-neutral-800">
                        {event.display_image ? (
                          <Image src={event.display_image} alt="" fill sizes="176px" className="object-cover" />
                        ) : (
                          <ProductImageFallback compact />
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
