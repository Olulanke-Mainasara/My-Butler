"use client";

import { usePathname } from "next/navigation";
import { useTransitionRouter } from "next-view-transitions";
import { toast } from "sonner";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useQueryClient } from "@tanstack/react-query";
import { getCollectionForEdit } from "@/lib/data/fetches";
import {
  getItemId,
  getStoragePathFromPublicUrl,
  invalidateTable,
} from "@/lib/utils";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { FormSkeleton } from "@/components/Custom-UI/Dashboard/FormLayout";
import { ItemUnavailable } from "@/components/Custom-UI/Placeholders/ItemUnavailable";
import { supabase } from "@/lib/supabase/client";
import { CollectionForm } from "../collection-form";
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

export default function EditCollectionPage() {
  const pathname = usePathname();
  const collectionId = getItemId(pathname.split("/").pop() || "");
  const router = useTransitionRouter();
  const queryClient = useQueryClient();
  const brandProfile = useBrandProfile();

  const { data: collection, isError } = useQuery(
    getCollectionForEdit(collectionId || ""),
    { enabled: !!collectionId }
  );

  // isError has to be checked before !collection: a failed query leaves it
  // undefined, so checking !collection first would show "Loading" forever.
  if (!collectionId || isError) {
    return (
      <ItemUnavailable
        title="This collection isn't available"
        backHref="/brand-dashboard/collections"
        backLabel="Back to collections"
      />
    );
  }

  if (!collection) {
    return (
      <FormSkeleton />
    );
  }

  if (brandProfile && collection.brand_id !== brandProfile.id) {
    return (
      <ItemUnavailable
        title="You can't edit this collection"
        description="It belongs to another brand."
        backHref="/brand-dashboard/collections"
        backLabel="Back to collections"
      />
    );
  }

  const handleDelete = async () => {
    const { error } = await supabase
      .from("collections")
      .delete()
      .eq("id", collection.id);

    if (error) {
      toast.error("Failed to delete collection. Please try again.");
      return;
    }

    const imagePath = collection.display_image
      ? getStoragePathFromPublicUrl(collection.display_image, "collections")
      : null;
    if (imagePath) {
      const { error: storageError } = await supabase.storage
        .from("collections")
        .remove([imagePath]);
      if (storageError) {
        console.error("Failed to clean up collection image:", storageError);
      }
    }

    invalidateTable(queryClient, "collections");
    toast.success("Collection deleted.");
    router.push("/brand-dashboard/collections");
  };

  return (
    <div className="space-y-6">
      <CollectionForm initialData={collection} />

      <section className="space-y-3 rounded-2xl border border-red-500/30 p-5 md:p-6 lg:mr-[21.5rem] xl:mr-[24.5rem]">
        <h2 className="text-lg font-semibold tracking-tight">Delete this collection</h2>
        <p className="max-w-xl text-sm text-neutral-500">
          Deleting a collection removes it permanently and cannot be undone.
          Products already assigned to it won&apos;t be deleted, but their
          collection reference will point to nothing until you reassign them.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="rounded-full">
              <Trash2 className="w-4 h-4" />
              Delete collection
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this collection?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete &quot;{collection.name}&quot;.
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
      </section>
    </div>
  );
}
