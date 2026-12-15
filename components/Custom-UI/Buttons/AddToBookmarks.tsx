"use client";

import { Button } from "@/components/Shad-UI/button";
import { cn } from "@/lib/utils";
import { Article } from "@/types/system-types/Article";
import { Collection } from "@/types/system-types/Collection";
import { Event } from "@/types/system-types/Event";
import { Product } from "@/types/system-types/Product";
import { BookmarkIcon } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { toggleBookmark } from "@/lib/data/mutations";
import { toast } from "sonner";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { useBookmarks } from "@/components/Providers/AllProviders";

const AddToBookmarks = ({
  item,
  targetType,
}: {
  item: Collection | Product | Article | Event;
  targetType: string;
}) => {
  const queryClient = useQueryClient();
  const customerProfile = useCustomerProfile();
  const bookmarks = useBookmarks();

  const isBookmarked = bookmarks?.some(
    (bookmark) => bookmark.target_id === item.id,
  );

  const { mutate: handleBookmark, isPending } = useMutation({
    mutationFn: () => toggleBookmark(supabase, targetType, item.id),

    onSuccess: (data) => {
      if (data === "added") {
        toast.success("Saved to your bookmarks");
      } else {
        toast("Removed from bookmarks");
      }

      // Simply invalidate all bookmark queries
      queryClient.invalidateQueries({
        predicate: (query) =>
          Array.isArray(query.queryKey) && query.queryKey.includes("bookmarks"),
      });
    },

    onError: (error) => {
      toast.error("Error modifying bookmarks");
      console.error(error);
    },
  });

  const handleClick = () => {
    if (!customerProfile) {
      toast.info("Log in to save bookmarks.");
      return;
    }

    if (!item?.id) {
      toast.error("Invalid ID");
      return;
    }

    handleBookmark();
  };

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={handleClick}
      disabled={isPending}
      aria-pressed={!!isBookmarked}
      aria-label={isBookmarked ? "Remove bookmark" : "Bookmark"}
      className={cn(
        "size-12 shrink-0 rounded-full bg-transparent transition-[background-color,transform,scale] duration-150 ease-out active:scale-90 dark:bg-transparent",
        isBookmarked &&
          "border-brandLight text-brandLight dark:border-brandDark dark:text-brandDark",
        isPending && "opacity-50",
      )}
    >
      <BookmarkIcon
        key={isBookmarked ? "on" : "off"}
        className={cn(
          "size-5 animate-count-bump",
          isBookmarked && "fill-current",
          isPending && "animate-pulse",
        )}
      />
    </Button>
  );
};

export default AddToBookmarks;
