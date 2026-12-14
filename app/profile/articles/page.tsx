"use client";

import { Button } from "@/components/Shad-UI/button";
import { Newspaper, PlusCircle } from "lucide-react";
import { Link } from "next-view-transitions";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { getBookmarkedItems } from "@/lib/data/fetches";
import ArticleCard from "@/components/Custom-UI/Cards/ArticleCard";
import { Article } from "@/types/system-types/Article";
import { useBookmarks } from "@/components/Providers/AllProviders";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { useMemo } from "react";
import { ProfilePageHeader } from "@/components/Custom-UI/Profile/ProfilePageHeader";
import { SavedPlaceholder } from "@/components/Custom-UI/Placeholders/SavedPlaceholder";

export default function Articles() {
  const bookmarks = useBookmarks();

  // Filter bookmark IDs for articles
  const filteredBookmarkIds = useMemo(() => {
    if (!bookmarks) return [];
    return bookmarks
      .filter((item) => item.target_type === "article")
      .map((item) => item.target_id);
  }, [bookmarks]);

  const hasArticleBookmarks = filteredBookmarkIds.length > 0;

  // Fetch bookmarked articles using React Query
  const {
    data: bookmarkItems,
    isPending,
    isError,
  } = useQuery(getBookmarkedItems(filteredBookmarkIds, "news"), {
    // Only run query when we have bookmark IDs
    enabled: hasArticleBookmarks,
  });

  // Type-safe filter for articles
  const articles = useMemo(() => {
    if (!bookmarkItems) return [];
    return bookmarkItems.filter(
      (item): item is Article =>
        typeof item === "object" && item !== null && "author" in item,
    );
  }, [bookmarkItems]);

  // Loading while the bookmarks themselves load (undefined), then while the
  // saved items do. Without the first part the empty state flashed up first.
  const isLoading = bookmarks === undefined || (hasArticleBookmarks && isPending);

  // Bookmarks have loaded and none are of this type.
  const showEmptyState = bookmarks !== undefined && !hasArticleBookmarks;

  // Nothing to list once loaded, so the placeholder's own browse button is
  // the only call to action on the page.
  const listEmpty = showEmptyState || (!isLoading && !isError && articles.length === 0);

  return (
    <div className="flex flex-col gap-4">
      <ProfilePageHeader
        title="Articles"
        description="View all your bookmarked articles."
        action={
          listEmpty ? undefined : (
            <Button asChild className="w-full md:w-auto">
              <Link href="/news" className="flex items-center">
                <PlusCircle />
                Add Article
              </Link>
            </Button>
          )
        }
      />

      {showEmptyState ? (
        <SavedPlaceholder
          icon={Newspaper}
          noun="articles"
          singular="article"
          browseHref="/news"
          browseLabel="Read the news"
        />
      ) : isLoading ? (
        <LoadingSkeleton />
      ) : isError ? (
        <SavedPlaceholder
          icon={Newspaper}
          noun="articles"
          singular="article"
          browseHref="/news"
          browseLabel="Read the news"
          variant="error"
        />
      ) : articles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 xl:gap-6">
          {articles.map((bookmark) => (
            <ArticleCard item={bookmark} key={bookmark.id} />
          ))}
        </div>
      ) : (
        <SavedPlaceholder
          icon={Newspaper}
          noun="articles"
          singular="article"
          browseHref="/news"
          browseLabel="Read the news"
          variant="unavailable"
        />
      )}
    </div>
  );
}
