import Image from "next/image";
import emptyGalleryDark from "@/public/Placeholders/Empty-Gallery/empty-gallery-dark.svg";
import emptyGalleryLight from "@/public/Placeholders/Empty-Gallery/empty-gallery-light.svg";

// Both pictures render and CSS picks one, so system dark mode gets the
// right art without waiting for the theme to load.
export function GalleryPlaceholder() {
  return (
    <section className="flex h-full flex-col items-center justify-center py-6 text-center animate-rise-in">
      <Image src={emptyGalleryLight} alt="" className="size-52 md:size-64 dark:hidden" />
      <Image src={emptyGalleryDark} alt="" className="hidden size-52 md:size-64 dark:block" />
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">No photos yet</h2>
      <p className="mt-2 max-w-xs text-neutral-500">
        Photos you take with the camera will show up here.
      </p>
    </section>
  );
}
