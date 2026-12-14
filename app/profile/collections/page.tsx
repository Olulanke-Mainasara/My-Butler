"use client";

import { Button } from "@/components/Shad-UI/button";
import { BookCopy, PlusCircle } from "lucide-react";
import { Link } from "next-view-transitions";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { getBookmarkedItems } from "@/lib/data/fetches";
import CollectionCard from "@/components/Custom-UI/Cards/CollectionCard";
import { Collection } from "@/types/system-types/Collection";
import { useBookmarks } from "@/components/Providers/AllProviders";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { useMemo } from "react";
import { ProfilePageHeader } from "@/components/Custom-UI/Profile/ProfilePageHeader";
import { SavedPlaceholder } from "@/components/Custom-UI/Placeholders/SavedPlaceholder";

export default function Collections() {
  const bookmarks = useBookmarks();

  // Filter bookmark IDs for collections
  const filteredBookmarkIds = useMemo(() => {
    if (!bookmarks) return [];
    return bookmarks
      .filter((item) => item.target_type === "collection")
      .map((item) => item.target_id);
  }, [bookmarks]);

  const hasProductBookmarks = filteredBookmarkIds.length > 0;

  // Fetch bookmarked collections using React Query
  const {
    data: bookmarkItems,
    isPending,
    isError,
  } = useQuery(getBookmarkedItems(filteredBookmarkIds, "collections"), {
    // Only run query when we have bookmark IDs
    enabled: hasProductBookmarks,
  });

  // Type-safe filter for collections
  const collections = useMemo(() => {
    if (!bookmarkItems) return [];
    return bookmarkItems.filter(
      (item): item is Collection =>
        typeof item === "object" &&
        item !== null &&
        !("price" in item) &&
        !("author" in item) &&
        !("location" in item),
    );
  }, [bookmarkItems]);

  // Loading while the bookmarks themselves load (undefined), then while the
  // saved items do. Without the first part the empty state flashed up first.
  const isLoading = bookmarks === undefined || (hasProductBookmarks && isPending);

  // Bookmarks have loaded and none are of this type.
  const showEmptyState = bookmarks !== undefined && !hasProductBookmarks;

  // Nothing to list once loaded, so the placeholder's own browse button is
  // the only call to action on the page.
  const listEmpty = showEmptyState || (!isLoading && !isError && collections.length === 0);

  return (
    <div className="flex flex-col gap-4">
      <ProfilePageHeader
        title="Collections"
        description="View all your bookmarked collections."
        action={
          listEmpty ? undefined : (
            <Button asChild className="w-full md:w-auto">
              <Link href="/collections" className="flex items-center">
                <PlusCircle />
                Add Collection
              </Link>
            </Button>
          )
        }
      />

      {showEmptyState ? (
        <SavedPlaceholder
          icon={BookCopy}
          noun="collections"
          singular="collection"
          browseHref="/collections"
          browseLabel="Browse collections"
        />
      ) : isLoading ? (
        <LoadingSkeleton />
      ) : isError ? (
        <SavedPlaceholder
          icon={BookCopy}
          noun="collections"
          singular="collection"
          browseHref="/collections"
          browseLabel="Browse collections"
          variant="error"
        />
      ) : collections.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 xl:gap-6">
          {collections.map((bookmark) => (
            <CollectionCard item={bookmark} key={bookmark.id} />
          ))}
        </div>
      ) : (
        <SavedPlaceholder
          icon={BookCopy}
          noun="collections"
          singular="collection"
          browseHref="/collections"
          browseLabel="Browse collections"
          variant="unavailable"
        />
      )}
    </div>
  );
}
