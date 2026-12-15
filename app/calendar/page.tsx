"use client";

import React from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarX, ChevronLeft, ChevronRight, Clock, MapPin, Wifi } from "lucide-react";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { getEvents } from "@/lib/data/fetches";
import { LAUNCH_MODE } from "@/lib/launch/mode";
import { buildItemSlugId, cn, convertRawDateToReadableTime } from "@/lib/utils";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";
import type { Event } from "@/types/system-types/Event";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const EASE = [0.23, 1, 0.32, 1] as const;

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** The 6 weeks (Monday first) that show a month, padded with its neighbours. */
function monthGrid(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  return Array.from(
    { length: 42 },
    (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - offset + i),
  );
}

function EventRow({ event }: { event: Event }) {
  return (
    <Link
      href={`/events/${buildItemSlugId(event.slug, event.id)}`}
      prefetch={false}
      className="group flex gap-4 rounded-xl p-2 -mx-2 transition-colors duration-150 hover:bg-neutral-100 dark:hover:bg-neutral-900"
    >
      <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900">
        {event.display_image ? (
          <Image
            src={event.display_image}
            alt=""
            fill
            sizes="64px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <ProductImageFallback compact />
        )}
      </div>
      <div className="min-w-0 space-y-1">
        <p className="truncate font-medium">{event.title}</p>
        <p className="flex items-center gap-1.5 text-sm text-neutral-500">
          <Clock className="size-3.5 shrink-0" />
          {convertRawDateToReadableTime(event.start_date)}
        </p>
        <p className="flex items-center gap-1.5 truncate text-sm text-neutral-500">
          {event.is_virtual ? <Wifi className="size-3.5 shrink-0" /> : <MapPin className="size-3.5 shrink-0" />}
          <span className="truncate">
            {event.is_virtual ? "Online" : (event.location ?? "Location to be announced")}
          </span>
        </p>
      </div>
    </Link>
  );
}

const CalendarPage = () => {
  const today = React.useMemo(() => startOfDay(new Date()), []);
  const [month, setMonth] = React.useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = React.useState(today);
  const [direction, setDirection] = React.useState(1);

  // Launch mode: no event queries (see lib/launch/mode.ts).
  const { data } = useQuery(getEvents(), { enabled: !LAUNCH_MODE });
  const events = React.useMemo(() => (data ?? []) as Event[], [data]);

  const byDay = React.useMemo(() => {
    const map = new Map<string, Event[]>();
    for (const event of events) {
      const key = dayKey(new Date(event.start_date));
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.start_date.localeCompare(b.start_date));
    }
    return map;
  }, [events]);

  const upcoming = React.useMemo(
    () =>
      events
        .filter((event) => new Date(event.start_date) >= today)
        .sort((a, b) => a.start_date.localeCompare(b.start_date))
        .slice(0, 4),
    [events, today],
  );

  const days = monthGrid(month);
  const selectedEvents = byDay.get(dayKey(selected)) ?? [];

  const shiftMonth = (by: number) => {
    setDirection(by);
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));
  };
  const goToday = () => {
    setDirection(today < month ? -1 : 1);
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(today);
  };

  return (
    <div className="px-4 pt-24 pb-16 md:px-5">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1fr_360px] lg:gap-10">
        {/* Month */}
        <section className="min-w-0 space-y-6">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-5xl font-semibold leading-none tracking-tight md:text-6xl">
                {month.toLocaleDateString("en-NG", { month: "long" })}
              </h1>
              <p className="mt-2 text-neutral-500">{month.getFullYear()}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToday}
                className="h-10 rounded-full border px-4 text-sm font-medium transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-900"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shiftMonth(-1)}
                className="flex size-10 items-center justify-center rounded-full border transition-[background-color,transform,scale] hover:bg-neutral-100 active:scale-90 dark:hover:bg-neutral-900"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shiftMonth(1)}
                className="flex size-10 items-center justify-center rounded-full border transition-[background-color,transform,scale] hover:bg-neutral-100 active:scale-90 dark:hover:bg-neutral-900"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </header>

          <div className="overflow-hidden rounded-2xl border">
            <div className="grid grid-cols-7 border-b">
              {WEEKDAYS.map((day) => (
                <p key={day} className="py-3 text-center text-sm text-neutral-500">
                  {day}
                </p>
              ))}
            </div>

            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              <motion.div
                key={`${month.getFullYear()}-${month.getMonth()}`}
                custom={direction}
                initial={{ opacity: 0, x: direction * 32 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -32 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="grid grid-cols-7"
              >
                {days.map((day, i) => {
                  const inMonth = day.getMonth() === month.getMonth();
                  const isToday = dayKey(day) === dayKey(today);
                  const isSelected = dayKey(day) === dayKey(selected);
                  const dayEvents = byDay.get(dayKey(day)) ?? [];
                  return (
                    <button
                      key={dayKey(day)}
                      type="button"
                      onClick={() => setSelected(day)}
                      aria-pressed={isSelected}
                      aria-label={`${day.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })}${dayEvents.length ? `, ${dayEvents.length} ${dayEvents.length === 1 ? "event" : "events"}` : ""}`}
                      className={cn(
                        "flex min-h-16 flex-col items-start gap-1 p-1.5 text-left transition-colors duration-150 md:min-h-28 md:p-2.5",
                        i % 7 !== 6 && "border-r",
                        i < 35 && "border-b",
                        isSelected
                          ? "bg-neutral-100 dark:bg-neutral-900"
                          : "hover:bg-neutral-50 dark:hover:bg-neutral-950",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-7 items-center justify-center rounded-full text-sm tabular-nums",
                          !inMonth && "text-neutral-400 dark:text-neutral-600",
                          isToday && "bg-black font-semibold text-white dark:bg-white dark:text-black",
                        )}
                      >
                        {day.getDate()}
                      </span>

                      {/* Titles from md up; dots on phones. */}
                      <span className="hidden w-full min-w-0 flex-col gap-1 md:flex">
                        {dayEvents.slice(0, 2).map((event) => (
                          <span
                            key={event.id}
                            className="truncate rounded-md bg-brandLight/10 px-1.5 py-0.5 text-xs font-medium text-brandLight dark:bg-brandDark/15 dark:text-brandDark"
                          >
                            {event.title}
                          </span>
                        ))}
                        {dayEvents.length > 2 && (
                          <span className="px-1.5 text-xs text-neutral-500">
                            +{dayEvents.length - 2} more
                          </span>
                        )}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="flex gap-0.5 md:hidden">
                          {dayEvents.slice(0, 3).map((event) => (
                            <span key={event.id} className="size-1.5 rounded-full bg-brandLight dark:bg-brandDark" />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* Selected day + coming up */}
        <aside className="h-fit space-y-8 lg:sticky lg:top-24 lg:pt-24">
          <section className="space-y-4">
            <div key={dayKey(selected)} className="animate-rise-in">
              <p className="text-sm text-neutral-500">
                {selected.toLocaleDateString("en-NG", { weekday: "long" })}
              </p>
              <h2 className="text-3xl font-semibold tracking-tight">
                {selected.toLocaleDateString("en-NG", { day: "numeric", month: "long" })}
              </h2>
            </div>

            {selectedEvents.length > 0 ? (
              <div className="space-y-1">
                {selectedEvents.map((event) => (
                  <EventRow key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-dashed p-4 text-sm text-neutral-500">
                <CalendarX className="size-5 shrink-0" />
                Nothing on this day.
              </div>
            )}
          </section>

          <section className="space-y-4 border-t pt-6">
            <h2 className="text-xl font-semibold tracking-tight">Coming up</h2>
            {LAUNCH_MODE ? (
              <p className="text-sm text-neutral-500">
                Shows, pop-ups and launches from brands will appear here once they&apos;re listed.
              </p>
            ) : upcoming.length > 0 ? (
              <div className="space-y-1">
                {upcoming.map((event) => (
                  <EventRow key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-neutral-500">No upcoming events yet.</p>
            )}
            <Link
              href="/events"
              className="group inline-flex items-center gap-1.5 text-sm font-medium"
            >
              All events
              <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default CalendarPage;
