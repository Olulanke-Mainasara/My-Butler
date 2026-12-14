"use client";

import { ProfilePageHeader } from "@/components/Custom-UI/Profile/ProfilePageHeader";
import { useState } from "react";
import { Link } from "next-view-transitions";
import { Camera } from "lucide-react";
import { Button } from "@/components/Shad-UI/button";
import { ProfileStatusFallback } from "@/components/Custom-UI/Placeholders/ProfileStatusFallback";
import { GalleryPlaceholder } from "@/components/Custom-UI/Placeholders/GalleryPlaceholder";
import { GalleryGrid, GallerySkeleton } from "@/components/Custom-UI/Gallery/GalleryGrid";
import { PhotoViewer } from "@/components/Custom-UI/Gallery/PhotoViewer";
import { useGalleryPhotos } from "@/hooks/use-gallery-photos";

const GRID = "grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";

const GalleryPage = () => {
  const { signedIn, photos, isLoading, isError, deletePhoto } = useGalleryPhotos();
  const [viewing, setViewing] = useState<number | null>(null);

  if (!signedIn) return <ProfileStatusFallback info="your saved photos" />;

  return (
    <div className="flex flex-col gap-6 pb-6">
      <ProfilePageHeader
        title="Gallery"
        description="Photos you've taken with the Drape camera."
        action={
          photos.length > 0 ? (
            <div className="flex items-center gap-3">
              <p className="text-sm text-neutral-500 tabular-nums">
                {photos.length} {photos.length === 1 ? "photo" : "photos"}
              </p>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="rounded-full transition-transform active:scale-[0.97]"
              >
                <Link href="/camera">
                  <Camera />
                  Open camera
                </Link>
              </Button>
            </div>
          ) : undefined
        }
      />

      {isLoading ? (
        <GallerySkeleton count={12} className={GRID} />
      ) : isError ? (
        <p className="rounded-2xl border border-dashed px-6 py-16 text-center text-red-600 dark:text-red-400">
          Couldn’t load your photos. Please try again.
        </p>
      ) : photos.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed px-6 pb-10">
          <GalleryPlaceholder />
          <Button asChild className="rounded-full transition-transform active:scale-[0.97]">
            <Link href="/camera">
              <Camera />
              Open camera
            </Link>
          </Button>
        </div>
      ) : (
        <GalleryGrid photos={photos} onOpen={setViewing} className={GRID} />
      )}

      <PhotoViewer
        photos={photos}
        index={viewing}
        onIndexChange={setViewing}
        onClose={() => setViewing(null)}
        onDelete={deletePhoto}
      />
    </div>
  );
};

export default GalleryPage;
