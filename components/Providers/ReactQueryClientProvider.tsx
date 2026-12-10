"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"; // Import
import { useState } from "react";

// PostgREST errors that will fail the same way every time, so retrying only
// delays the "not available" state by several seconds of spinner:
// - PGRST116: .single() matched no rows (deleted, or hidden by RLS)
// - 22P02: invalid input syntax, e.g. a malformed UUID taken from the URL
const NON_RETRYABLE_ERROR_CODES = new Set(["PGRST116", "22P02"]);
const MAX_RETRIES = 3; // React Query's default

function shouldRetry(failureCount: number, error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === "string" && NON_RETRYABLE_ERROR_CODES.has(code)) {
    return false;
  }
  return failureCount < MAX_RETRIES;
}

// What brands publish. These aren't live-updated (that would make every
// open browser refetch the full catalog on every change, including the
// rating update after each review), so instead they refetch when you come
// back to the tab - only if older than staleTime, and in the background,
// without a loading state.
const CATALOG_TABLES = ["products", "collections", "events", "news", "brands"];

function isCatalogQuery(query: { queryKey: readonly unknown[] }) {
  return CATALOG_TABLES.some((table) => query.queryKey.includes(table));
}

export const ReactQueryClientProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Catalog and profile data can change from other sessions (a
            // brand adding a product, another tab editing a profile), so an
            // infinite staleTime meant nothing ever refetched in a live
            // session. Queries that genuinely never change can still opt
            // into a longer staleTime per-call.
            staleTime: 2 * 60 * 1000,
            gcTime: 10 * 60 * 1000,
            refetchOnWindowFocus: isCatalogQuery,
            retry: shouldRetry,
          },
        },
      })
  );
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
};
