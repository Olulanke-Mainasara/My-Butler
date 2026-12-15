"use client";

import { usePathname } from "next/navigation";
import { useTransitionRouter } from "next-view-transitions";
import { toast } from "sonner";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useQueryClient } from "@tanstack/react-query";
import { getEvent } from "@/lib/data/fetches";
import {
  getItemId,
  getStoragePathFromPublicUrl,
  invalidateTable,
} from "@/lib/utils";
import { useBrandProfile } from "@/components/Providers/UserProvider";
import { FormSkeleton } from "@/components/Custom-UI/Dashboard/FormLayout";
import { ItemUnavailable } from "@/components/Custom-UI/Placeholders/ItemUnavailable";
import { supabase } from "@/lib/supabase/client";
import { EventForm } from "../event-form";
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

export default function EditEventPage() {
  const pathname = usePathname();
  const eventId = getItemId(pathname.split("/").pop() || "");
  const router = useTransitionRouter();
  const queryClient = useQueryClient();
  const brandProfile = useBrandProfile();

  const { data: event, isError } = useQuery(getEvent(eventId || ""), {
    enabled: !!eventId,
  });

  // isError has to be checked before !event: a failed query leaves event
  // undefined, so checking !event first would show "Loading" forever.
  if (!eventId || isError) {
    return (
      <ItemUnavailable
        title="This event isn't available"
        backHref="/brand-dashboard/events"
        backLabel="Back to events"
      />
    );
  }

  if (!event) {
    return (
      <FormSkeleton />
    );
  }

  if (brandProfile && event.brand_id !== brandProfile.id) {
    return (
      <ItemUnavailable
        title="You can't edit this event"
        description="It belongs to another brand."
        backHref="/brand-dashboard/events"
        backLabel="Back to events"
      />
    );
  }

  const handleDelete = async () => {
    const { error } = await supabase
      .from("events")
      .delete()
      .eq("id", event.id);

    if (error) {
      toast.error("Failed to delete event. Please try again.");
      return;
    }

    const imagePath = event.display_image
      ? getStoragePathFromPublicUrl(event.display_image, "events")
      : null;
    if (imagePath) {
      const { error: storageError } = await supabase.storage
        .from("events")
        .remove([imagePath]);
      if (storageError) {
        console.error("Failed to clean up event image:", storageError);
      }
    }

    invalidateTable(queryClient, "events");
    toast.success("Event deleted.");
    router.push("/brand-dashboard/events");
  };

  return (
    <div className="space-y-6">
      <EventForm initialData={event} />

      <section className="space-y-3 rounded-2xl border border-red-500/30 p-5 md:p-6 lg:mr-[21.5rem] xl:mr-[24.5rem]">
        <h2 className="text-lg font-semibold tracking-tight">Delete this event</h2>
        <p className="max-w-xl text-sm text-neutral-500">
          Deleting an event removes it permanently and cannot be undone.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="rounded-full">
              <Trash2 className="w-4 h-4" />
              Delete event
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this event?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete &quot;{event.title}&quot;. This
                action cannot be undone.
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
