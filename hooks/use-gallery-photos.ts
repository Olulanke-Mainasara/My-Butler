"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { supabase } from "@/lib/supabase/client";
import { getImages } from "@/lib/data/fetches";
import { deleteImage, savePhotoToGallery } from "@/lib/data/mutations";
import type { Image as GalleryPhoto } from "@/types/system-types/Image";

export type { GalleryPhoto };

const isGalleryQuery = (queryKey: readonly unknown[]) =>
  queryKey.includes("camera_pictures");

/**
 * The signed-in customer's camera photos, newest first, with save and
 * delete. Shared by the camera's gallery sheet and /profile/gallery.
 */
export function useGalleryPhotos() {
  const customerProfile = useCustomerProfile();
  const userId = customerProfile?.id;
  const queryClient = useQueryClient();

  const query = useQuery(getImages(userId ?? ""), { enabled: !!userId });

  // Resolves once the list has been fetched again, so callers can wait for
  // the gallery to reflect the change.
  const refresh = () =>
    queryClient.invalidateQueries({
      predicate: (q) => Array.isArray(q.queryKey) && isGalleryQuery(q.queryKey),
    });

  const save = useMutation({
    mutationFn: (photo: Blob) => {
      if (!userId) throw new Error("Log in to save photos.");
      return savePhotoToGallery(supabase, userId, photo);
    },
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: (photo: GalleryPhoto) => deleteImage(supabase, photo.path),
    onSuccess: refresh,
  });

  return {
    signedIn: !!userId,
    photos: (query.data ?? []) as GalleryPhoto[],
    isLoading: !!userId && query.isPending,
    isError: query.isError,
    savePhoto: save.mutateAsync,
    deletePhoto: remove.mutateAsync,
    isDeleting: remove.isPending,
  };
}
