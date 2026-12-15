const BLOCK = "animate-pulse bg-neutral-200 dark:bg-neutral-900";

/**
 * Product cards standing in for a collection's products while they load:
 * the photo frame, then the name and price lines, laid out like ProductCard.
 */
export function CollectionProductsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-5" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className={`aspect-4/5 rounded-xl ${BLOCK}`} />
          <div className="mt-3 flex items-start justify-between gap-3">
            <div className={`h-4 w-3/5 rounded ${BLOCK}`} />
            <div className={`h-4 w-16 rounded ${BLOCK}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * A collection page while it loads, in the page's own layout: the photo
 * half with the category, name and description at its foot, and the
 * products half with its heading and a grid of cards.
 */
export function CollectionSkeleton() {
  return (
    <div
      className="flex flex-col pt-14 xl:h-screen xl:flex-row"
      role="status"
      aria-label="Loading collection"
    >
      <div className={`relative h-[30vh] w-full xl:h-full xl:w-1/2 ${BLOCK}`}>
        <div className="absolute inset-x-0 bottom-0 space-y-3 px-4 pb-4 md:px-5 md:pb-5">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-full bg-neutral-300 dark:bg-neutral-800" />
            <div className="h-6 w-24 rounded-full bg-neutral-300 dark:bg-neutral-800" />
          </div>
          <div className="h-10 w-3/5 rounded-lg bg-neutral-300 md:h-14 dark:bg-neutral-800" />
          <div className="h-4 w-4/5 max-w-md rounded bg-neutral-300 dark:bg-neutral-800" />
        </div>
      </div>

      <div className="w-full px-4 pt-2 md:px-5 xl:w-1/2 xl:overflow-hidden">
        <div className="space-y-2">
          <h2 className="text-3xl font-semibold tracking-tighter text-neutral-300 md:text-4xl dark:text-neutral-700">
            Products
          </h2>
          <CollectionProductsSkeleton />
        </div>
      </div>
    </div>
  );
}
