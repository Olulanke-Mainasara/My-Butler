"use client";

import { usePathname } from "next/navigation";
import { useTransitionRouter } from "next-view-transitions";
import { toast } from "sonner";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useQueryClient } from "@tanstack/react-query";
import { getArticle } from "@/lib/data/fetches";
import {
  getItemId,
  getStoragePathFromPublicUrl,
  invalidateTable,
} from "@/lib/utils";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { Icons } from "@/components/Custom-UI/icons";
import { ItemUnavailable } from "@/components/Custom-UI/Placeholders/ItemUnavailable";
import { supabase } from "@/lib/supabase/client";
import { ArticleForm } from "../article-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/Shad-UI/alert-dialog";
import { Button } from "@/components/Shad-UI/button";
import { Trash2 } from "lucide-react";

export default function EditArticlePage() {
  const pathname = usePathname();
  const articleId = getItemId(pathname.split("/").pop() || "");
  const router = useTransitionRouter();
  const queryClient = useQueryClient();
  const brandProfile = useBrandProfile();

  const { data: article, isError } = useQuery(getArticle(articleId || ""), {
    enabled: !!articleId,
  });

  // isError has to be checked before !article: a failed query leaves it
  // undefined, so checking !article first would show "Loading" forever.
  if (!articleId || isError) {
    return (
      <ItemUnavailable
        title="This article isn't available"
        backHref="/brand-dashboard/articles"
        backLabel="Back to articles"
      />
    );
  }

  if (!article) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Icons.spinner className="w-6 h-6 animate-spin" /> Loading
      </div>
    );
  }

  if (brandProfile && article.brand_id !== brandProfile.id) {
    return (
      <ItemUnavailable
        title="You can't edit this article"
        description="It belongs to another brand."
        backHref="/brand-dashboard/articles"
        backLabel="Back to articles"
      />
    );
  }

  const handleDelete = async () => {
    const { error } = await supabase
      .from("news")
      .delete()
      .eq("id", article.id);

    if (error) {
      toast.error("Failed to delete article. Please try again.");
      return;
    }

    const imagePath = article.display_image
      ? getStoragePathFromPublicUrl(article.display_image, "news")
      : null;
    if (imagePath) {
      const { error: storageError } = await supabase.storage
        .from("news")
        .remove([imagePath]);
      if (storageError) {
        console.error("Failed to clean up article image:", storageError);
      }
    }

    invalidateTable(queryClient, "news");
    toast.success("Article deleted.");
    router.push("/brand-dashboard/articles");
  };

  return (
    <div className="space-y-8">
      <ArticleForm initialData={article} />

      <div className="xl:max-w-screen-sm space-y-2 pt-6 border-t border-destructive/30">
        <h3 className="text-lg font-semibold text-destructive">Danger Zone</h3>
        <p className="text-sm opacity-70">
          Deleting an article removes it permanently and cannot be undone.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">
              <Trash2 className="w-4 h-4" />
              Delete Article
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this article?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete &quot;{article.title}&quot;.
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
