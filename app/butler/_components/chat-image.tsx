"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/Shad-UI/dialog";
import { localPreviewFor } from "@/lib/chat/images";
import { cn } from "@/lib/utils";

/**
 * A photo someone sent Butler. Opens full size in a dialog. Photos this tab
 * just uploaded show from memory, so a sent message never waits on them.
 *
 * Plain <img> on purpose: the files are private and served by our own
 * route with the visitor's cookie, which Next's image optimizer (fetching
 * server-side, without cookies) can't do.
 */
export function ChatImage({
  url,
  alt,
  className,
}: {
  url: string;
  alt: string;
  className?: string;
}) {
  const src = localPreviewFor(url) ?? url;
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-neutral-200/70 text-xs text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400",
          className,
        )}
      >
        <ImageOff className="size-4" />
        Image unavailable
      </div>
    );
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`View ${alt}`}
          className={cn(
            "relative overflow-hidden rounded-2xl bg-neutral-200/70 transition-transform duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:bg-neutral-900",
            className,
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn(
              "size-full object-cover transition-opacity duration-300 ease-out",
              loaded ? "opacity-100" : "opacity-0",
            )}
          />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-[min(90vw,56rem)] border-0 bg-transparent p-0 shadow-none sm:rounded-2xl dark:bg-transparent">
        <DialogTitle className="sr-only">{alt}</DialogTitle>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="max-h-[85dvh] w-full rounded-2xl object-contain"
        />
      </DialogContent>
    </Dialog>
  );
}
