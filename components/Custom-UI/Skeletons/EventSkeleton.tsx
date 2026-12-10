export function EventSkeleton() {
  return (
    <div className="min-h-screen bg-lightBackground dark:bg-darkBackground">
      {/* Hero Section Skeleton */}
      <div className="relative h-[70vh] bg-neutral-200 dark:bg-neutral-800 animate-pulse">
        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-transparent" />
        <div className="absolute inset-0 flex items-center">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-24 h-6 bg-white/20 rounded-full"></div>
                <div className="w-32 h-6 bg-white/20 rounded-full"></div>
              </div>
              <div className="h-20 bg-white/20 rounded-lg mb-6"></div>
              <div className="flex gap-4">
                <div className="w-40 h-12 bg-white/20 rounded-lg"></div>
                <div className="w-32 h-12 bg-white/20 rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Event Details Skeleton */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-6xl mx-auto">
          {/* Quick Info Cards Skeleton */}
          <div className="grid md:grid-cols-3 gap-6 mb-16 -mt-24 relative z-10">
            {[...Array(3)].map((_, index) => (
              <div
                key={index}
                className="bg-white dark:bg-neutral-900 shadow-xl rounded-lg p-6"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-neutral-200 dark:bg-neutral-800 rounded-full animate-pulse"></div>
                  <div>
                    <div className="h-4 w-20 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse mb-1"></div>
                    <div className="h-3 w-16 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse"></div>
                  </div>
                </div>
                <div className="h-5 w-32 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse mb-1"></div>
                <div className="h-3 w-24 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse"></div>
              </div>
            ))}
          </div>

          {/* Event Description Skeleton */}
          <div className="grid lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl p-8 md:p-12 shadow-sm border">
                <div className="h-8 w-64 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse mb-6"></div>
                <div className="space-y-4">
                  {[...Array(6)].map((_, index) => (
                    <div key={index} className="space-y-2">
                      <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse"></div>
                      <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse w-5/6"></div>
                    </div>
                  ))}
                </div>

                <div className="h-6 w-32 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse mt-8 mb-4"></div>
                <div className="space-y-3">
                  {[...Array(5)].map((_, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-neutral-200 dark:bg-neutral-800 rounded-full mt-2 animate-pulse"></div>
                      <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse flex-1"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sidebar Skeleton */}
            <div className="space-y-6">
              <div className="bg-neutral-100 dark:bg-neutral-900 rounded-lg p-6">
                <div className="h-6 w-32 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse mb-4"></div>
                <div className="space-y-4">
                  {[...Array(3)].map((_, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="w-5 h-5 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse"></div>
                      <div className="h-4 w-24 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse"></div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm border">
                <div className="h-6 w-24 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse mb-4"></div>
                <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse mb-6"></div>
                <div className="w-full h-12 bg-neutral-200 dark:bg-neutral-800 rounded-lg animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
