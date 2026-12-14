"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ImageIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/Shad-UI/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/Shad-UI/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useGalleryPhotos } from "@/hooks/use-gallery-photos";
import { GalleryPlaceholder } from "../Placeholders/GalleryPlaceholder";
import { ProfileStatusFallback } from "../Placeholders/ProfileStatusFallback";
import { GalleryGrid, GallerySkeleton } from "./GalleryGrid";
import { PhotoViewer } from "./PhotoViewer";

/**
 * The camera's gallery button (showing the latest photo, like a phone's
 * camera) and the sheet it opens: a bottom drawer on phones, a dialog on
 * wider screens.
 */
export function GallerySheet() {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const { signedIn, photos, isLoading, isError, deletePhoto } = useGalleryPhotos();
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const latest = photos[0];

  const trigger = (
    <button
      type="button"
      aria-label="Open your gallery"
      className="relative flex size-12 items-center justify-center overflow-hidden rounded-xl bg-black/45 ring-2 ring-white/85 transition-transform duration-150 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-brandDark"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {latest ? (
          // A new photo pops into the thumbnail as it's saved.
          <motion.span
            key={latest.id}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", duration: 0.45, bounce: 0.3 }}
            className="absolute inset-0"
          >
            <Image src={latest.image_url} alt="" fill sizes="48px" className="object-cover" />
          </motion.span>
        ) : (
          <motion.span key="empty" className="flex">
            <ImageIcon className="size-6 text-white" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );

  const body = !signedIn ? (
    <ProfileStatusFallback info="your saved photos" close={setOpen} />
  ) : isLoading ? (
    <GallerySkeleton />
  ) : isError ? (
    <p className="py-16 text-center text-sm text-red-600 dark:text-red-400">
      Couldn’t load your photos. Please try again.
    </p>
  ) : photos.length === 0 ? (
    <GalleryPlaceholder />
  ) : (
    <GalleryGrid photos={photos} onOpen={setViewing} />
  );

  const count = photos.length > 0 ? `${photos.length} ${photos.length === 1 ? "photo" : "photos"}` : "Your saved photos";

  return (
    <>
      {isDesktop ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>{trigger}</DialogTrigger>
          <DialogContent className="flex max-h-[80dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl sm:rounded-2xl">
            <DialogHeader className="px-6 pt-6 pb-4 text-left">
              <DialogTitle className="text-2xl font-semibold tracking-tight">Gallery</DialogTitle>
              <DialogDescription>{count}</DialogDescription>
            </DialogHeader>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{body}</div>
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>{trigger}</DrawerTrigger>
          <DrawerContent className="h-[75dvh] max-h-[90dvh]">
            <DrawerHeader className="px-4 pt-3 pb-3 text-left">
              <DrawerTitle className="text-2xl font-semibold tracking-tight">Gallery</DrawerTitle>
              <DrawerDescription>{count}</DrawerDescription>
            </DrawerHeader>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              {body}
            </div>
          </DrawerContent>
        </Drawer>
      )}

      <PhotoViewer
        photos={photos}
        index={viewing}
        onIndexChange={setViewing}
        onClose={() => setViewing(null)}
        onDelete={deletePhoto}
      />
    </>
  );
}
