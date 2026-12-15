"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Share,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/Shad-UI/dialog";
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
import { Spinner } from "@/components/Shad-UI/spinner";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { GalleryPhoto } from "@/hooks/use-gallery-photos";
import {
  downloadBlob,
  fetchBlob,
  photoFilename,
  shareImage,
  useCanShareFiles,
} from "@/lib/camera/share";
import { takenOn } from "./GalleryGrid";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SWIPE_DISTANCE = 80;
const SWIPE_VELOCITY = 500;

// Photos slide in the direction you're moving through them; opening one
// (direction 0) just settles in.
const slide: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 48,
    scale: direction === 0 ? 0.97 : 1,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.3, ease: EASE_OUT },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -48,
    transition: { duration: 0.2, ease: EASE_OUT },
  }),
};

function ViewerButton({
  label,
  onClick,
  disabled,
  tone = "default",
  children,
  ...props
}: {
  label: string;
  tone?: "default" | "danger";
} & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-medium text-white transition-[background-color,transform,scale] duration-150 ease-out hover:bg-white/15 active:scale-[0.97] disabled:opacity-50 [&_svg]:size-4",
        tone === "danger" && "hover:bg-red-500/25 hover:text-red-100",
      )}
      {...props}
    >
      {children}
      {label}
    </button>
  );
}

/**
 * Full-screen view of one gallery photo, with the rest a swipe (or arrow
 * key) away. Controlled: `index` is the open photo, null when closed.
 */
export function PhotoViewer({
  photos,
  index,
  onIndexChange,
  onClose,
  onDelete,
}: {
  photos: GalleryPhoto[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onDelete: (photo: GalleryPhoto) => Promise<unknown>;
}) {
  const [direction, setDirection] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const canShare = useCanShareFiles();
  const touch = useMediaQuery("(pointer: coarse)");

  // The list can shrink under an open viewer (a delete), so clamp rather
  // than trust the index.
  const open = index !== null && photos.length > 0;
  const current = open ? Math.min(index, photos.length - 1) : 0;
  const photo = open ? photos[current] : undefined;

  const go = (step: 1 | -1) => {
    const next = current + step;
    if (next < 0 || next >= photos.length) return;
    setDirection(step);
    onIndexChange(next);
  };

  const withBlob = async (action: (blob: Blob, filename: string) => unknown) => {
    if (!photo) return;
    setBusy(true);
    try {
      const blob = await fetchBlob(photo.image_url);
      await action(blob, photoFilename(new Date(photo.created_at)));
    } catch {
      toast.error("Couldn’t load that photo. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!photo) return;
    setDeleting(true);
    try {
      await onDelete(photo);
      toast.success("Photo deleted");
      setConfirming(false);
      // The next photo slides into its place; the last one closes the viewer.
      // (`photos` is still the list from before the delete.)
      if (photos.length <= 1) {
        setDirection(0);
        onClose();
      } else {
        setDirection(1);
      }
    } catch {
      toast.error("Couldn’t delete that photo. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setDirection(0);
          onClose();
        }
      }}
    >
      <DialogContent
        showX={false}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") go(-1);
          if (event.key === "ArrowRight") go(1);
        }}
        className="flex h-dvh w-screen max-w-none flex-col gap-0 rounded-none border-0 bg-black p-0 text-white sm:rounded-none dark:bg-black"
      >
        {photo && (
          <>
            <DialogTitle className="sr-only">
              Photo {current + 1} of {photos.length}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Taken {takenOn(photo.created_at)}
            </DialogDescription>

            <header className="flex h-16 shrink-0 items-center justify-between px-4">
              <div className="text-sm leading-tight">
                <p className="font-medium">{takenOn(photo.created_at)}</p>
                <p className="text-white/60 tabular-nums">
                  {current + 1} of {photos.length}
                </p>
              </div>
              <DialogClose
                aria-label="Close"
                className="inline-flex size-10 items-center justify-center rounded-full bg-white/10 transition-[background-color,transform,scale] duration-150 ease-out hover:bg-white/15 active:scale-90"
              >
                <X className="size-5" />
              </DialogClose>
            </header>

            <div className="relative min-h-0 flex-1 overflow-hidden">
              <AnimatePresence initial={false} custom={direction} mode="popLayout">
                <motion.div
                  key={photo.id}
                  custom={direction}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  drag={photos.length > 1 ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.5}
                  onDragEnd={(_, info) => {
                    // A quick flick is enough; no need to drag past a line.
                    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) go(1);
                    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) go(-1);
                  }}
                  className="absolute inset-0 touch-pan-y px-2"
                >
                  <Image
                    src={photo.image_url}
                    alt={`Photo taken ${takenOn(photo.created_at)}`}
                    fill
                    sizes="100vw"
                    priority
                    draggable={false}
                    className="pointer-events-none object-contain select-none"
                  />
                </motion.div>
              </AnimatePresence>

              {!touch &&
                ([-1, 1] as const).map((step) => {
                  const hidden = step === -1 ? current === 0 : current === photos.length - 1;
                  return (
                    <button
                      key={step}
                      type="button"
                      aria-label={step === -1 ? "Previous photo" : "Next photo"}
                      onClick={() => go(step)}
                      tabIndex={hidden ? -1 : 0}
                      className={cn(
                        "absolute top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-[background-color,opacity,transform,translate,scale] duration-200 ease-out hover:bg-white/20 active:scale-90",
                        step === -1 ? "left-4" : "right-4",
                        hidden && "pointer-events-none opacity-0",
                      )}
                    >
                      {step === -1 ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
                    </button>
                  );
                })}
            </div>

            <footer className="flex shrink-0 items-center justify-center gap-2 px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {canShare && touch ? (
                <ViewerButton label="Share" disabled={busy} onClick={() => withBlob(shareImage)}>
                  {busy ? <Spinner /> : <Share />}
                </ViewerButton>
              ) : (
                <ViewerButton label="Download" disabled={busy} onClick={() => withBlob(downloadBlob)}>
                  {busy ? <Spinner /> : <Download />}
                </ViewerButton>
              )}

              <AlertDialog open={confirming} onOpenChange={(next) => !deleting && setConfirming(next)}>
                <AlertDialogTrigger asChild>
                  <ViewerButton label="Delete" tone="danger">
                    <Trash2 />
                  </ViewerButton>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-lightBackground dark:bg-darkBackground">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
                    <AlertDialogDescription>
                      It will be removed from your gallery for good.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      disabled={deleting}
                      onClick={(event) => {
                        // Stay open until the delete has actually happened.
                        event.preventDefault();
                        void confirmDelete();
                      }}
                      className="bg-red-600 text-white hover:bg-red-600/90 dark:bg-red-600 dark:text-white dark:hover:bg-red-600/90"
                    >
                      {deleting && <Spinner />}
                      {deleting ? "Deleting" : "Delete"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </footer>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
