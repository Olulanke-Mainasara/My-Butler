"use client";

import { Button } from "@/components/Shad-UI/button";
import { PartyPopper, PlusCircle } from "lucide-react";
import { Link } from "next-view-transitions";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { getBookmarkedItems } from "@/lib/data/fetches";
import EventCard from "@/components/Custom-UI/Cards/EventCard";
import { useBookmarks } from "@/components/Providers/AllProviders";
import { Event } from "@/types/system-types/Event";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { useMemo } from "react";
import { ProfilePageHeader } from "@/components/Custom-UI/Profile/ProfilePageHeader";
import { SavedPlaceholder } from "@/components/Custom-UI/Placeholders/SavedPlaceholder";

export default function Events() {
  const bookmarks = useBookmarks();

  // Filter bookmark IDs for events
  const filteredBookmarkIds = useMemo(() => {
    if (!bookmarks) return [];
    return bookmarks
      .filter((item) => item.target_type === "event")
      .map((item) => item.target_id);
  }, [bookmarks]);

  const hasEventBookmarks = filteredBookmarkIds.length > 0;

  // Fetch bookmarked events using React Query
  const {
    data: bookmarkItems,
    isPending,
    isError,
  } = useQuery(getBookmarkedItems(filteredBookmarkIds, "events"), {
    // Only run query when we have bookmark IDs
    enabled: hasEventBookmarks,
  });

  // Type-safe filter for events
  const events = useMemo(() => {
    if (!bookmarkItems) return [];
    return bookmarkItems.filter(
      (item): item is Event =>
        typeof item === "object" && item !== null && "location" in item,
    );
  }, [bookmarkItems]);

  // Loading while the bookmarks themselves load (undefined), then while the
  // saved items do. Without the first part the empty state flashed up first.
  const isLoading = bookmarks === undefined || (hasEventBookmarks && isPending);

  // Bookmarks have loaded and none are of this type.
  const showEmptyState = bookmarks !== undefined && !hasEventBookmarks;

  // Nothing to list once loaded, so the placeholder's own browse button is
  // the only call to action on the page.
  const listEmpty = showEmptyState || (!isLoading && !isError && events.length === 0);

  return (
    <div className="flex flex-col gap-4">
      <ProfilePageHeader
        title="Events"
        description="View all your bookmarked events."
        action={
          listEmpty ? undefined : (
            <Button asChild className="w-full md:w-auto">
              <Link href="/events" className="flex items-center">
                <PlusCircle />
                Add Event
              </Link>
            </Button>
          )
        }
      />

      {showEmptyState ? (
        <SavedPlaceholder
          icon={PartyPopper}
          noun="events"
          singular="event"
          browseHref="/events"
          browseLabel="Browse events"
        />
      ) : isLoading ? (
        <LoadingSkeleton />
      ) : isError ? (
        <SavedPlaceholder
          icon={PartyPopper}
          noun="events"
          singular="event"
          browseHref="/events"
          browseLabel="Browse events"
          variant="error"
        />
      ) : events.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 xl:gap-6">
          {events.map((bookmark) => (
            <EventCard item={bookmark} key={bookmark.id} />
          ))}
        </div>
      ) : (
        <SavedPlaceholder
          icon={PartyPopper}
          noun="events"
          singular="event"
          browseHref="/events"
          browseLabel="Browse events"
          variant="unavailable"
        />
      )}
    </div>
  );
}
