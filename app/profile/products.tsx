"use client";
import { Button } from "@/components/Shad-UI/button";
import { PlusCircle, ShoppingBag } from "lucide-react";
import { Link } from "next-view-transitions";
import ProductCard from "@/components/Custom-UI/Cards/ProductCard";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { getBookmarkedItems } from "@/lib/data/fetches";
import { useBookmarks } from "@/components/Providers/AllProviders";
import { Product } from "@/types/system-types/Product";
import LoadingSkeleton from "@/components/Custom-UI/Skeletons/LoadingSkeleton";
import { useMemo } from "react";
import { ProfilePageHeader } from "@/components/Custom-UI/Profile/ProfilePageHeader";
import { SavedPlaceholder } from "@/components/Custom-UI/Placeholders/SavedPlaceholder";

export default function Products() {
  const bookmarks = useBookmarks();

  // Filter bookmark IDs for products
  const filteredBookmarkIds = useMemo(() => {
    if (!bookmarks) return [];
    return bookmarks
      .filter((item) => item.target_type === "product")
      .map((item) => item.target_id);
  }, [bookmarks]);

  const hasProductBookmarks = filteredBookmarkIds.length > 0;

  // Fetch bookmarked products using React Query
  const {
    data: bookmarkItems,
    isPending,
    isError,
  } = useQuery(getBookmarkedItems(filteredBookmarkIds, "products"), {
    // Only run query when we have bookmark IDs
    enabled: hasProductBookmarks,
  });

  // Type-safe filter for products
  const products = useMemo(() => {
    if (!bookmarkItems) return [];
    return bookmarkItems.filter(
      (item): item is Product =>
        typeof item === "object" && item !== null && "price" in item,
    );
  }, [bookmarkItems]);

  // Loading while the bookmarks themselves load (undefined), then while the
  // saved items do. Without the first part the empty state flashed up first.
  const isLoading = bookmarks === undefined || (hasProductBookmarks && isPending);

  // Bookmarks have loaded and none are of this type.
  const showEmptyState = bookmarks !== undefined && !hasProductBookmarks;

  // Nothing to list once loaded, so the placeholder's own browse button is
  // the only call to action on the page.
  const listEmpty = showEmptyState || (!isLoading && !isError && products.length === 0);

  return (
    <div className="flex flex-col gap-4">
      <ProfilePageHeader
        title="Products"
        description="View all your bookmarked products."
        action={
          listEmpty ? undefined : (
            <Button asChild className="w-full md:w-auto">
              <Link href="/shop" className="flex items-center">
                <PlusCircle />
                Add Product
              </Link>
            </Button>
          )
        }
      />

      {/* Show empty state if no bookmarks exist */}
      {showEmptyState ? (
        <SavedPlaceholder
          icon={ShoppingBag}
          noun="products"
          singular="product"
          browseHref="/shop"
          browseLabel="Browse the shop"
        />
      ) : isLoading ? (
        <LoadingSkeleton />
      ) : isError ? (
        <SavedPlaceholder
          icon={ShoppingBag}
          noun="products"
          singular="product"
          browseHref="/shop"
          browseLabel="Browse the shop"
          variant="error"
        />
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5 xl:gap-6">
          {products.map((bookmark, index) => (
            <ProductCard item={bookmark} key={bookmark.id || index} />
          ))}
        </div>
      ) : (
        <SavedPlaceholder
          icon={ShoppingBag}
          noun="products"
          singular="product"
          browseHref="/shop"
          browseLabel="Browse the shop"
          variant="unavailable"
        />
      )}
    </div>
  );
}
