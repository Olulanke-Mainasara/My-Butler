import { tool } from "ai";
import { z } from "zod";
import { supabase } from "@/lib/supabase/client";

// Tools the Butler can call to ground its answers in real catalog data
// instead of guessing. Each returns a small, bounded result set - the model
// should summarize/recommend from these, not dump them verbatim.

const QUERY_DESCRIPTION =
  "One or two plain keywords to match against the name. Leave it out to list everything; never send wildcards like * or words like 'all'.";

/**
 * The keyword to match, or null for "no name filter". Asked for "the
 * cheapest items", the model searched for "*" to mean "everything": the
 * data API reads * in a like pattern as a wildcard, so it matched every
 * row while the chat showed `Found 3 products for "*"`. Wildcard
 * characters are stripped, and words that mean "anything" drop the filter.
 */
function keyword(query: string | undefined): string | null {
  const cleaned = (query ?? "").replace(/[*%\\]/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned || /^(all|any|anything|everything|items?|products?)$/i.test(cleaned)) {
    return null;
  }
  return cleaned;
}

const PRODUCT_SORTS = {
  newest: { column: "created_at", ascending: false },
  price_low_to_high: { column: "price", ascending: true },
  price_high_to_low: { column: "price", ascending: false },
} as const;

export const searchProducts = tool({
  description:
    "Search the product catalog by name, price range and order. Use this whenever the user asks for product recommendations, wants to buy something, or asks what's available. For the cheapest or most affordable items use sort price_low_to_high; for premium or most expensive, price_high_to_low. Prices are in naira.",
  inputSchema: z.object({
    query: z.string().optional().describe(QUERY_DESCRIPTION),
    minPrice: z.number().optional(),
    maxPrice: z.number().optional(),
    sort: z
      .enum(["newest", "price_low_to_high", "price_high_to_low"])
      .default("newest")
      .describe("Order of the results"),
    limit: z.number().min(1).max(10).default(5),
  }),
  execute: async ({ query, minPrice, maxPrice, sort, limit }) => {
    const term = keyword(query);
    const order = PRODUCT_SORTS[sort];
    let request = supabase
      .from("products")
      .select(
        "id, slug, name, description, price, stock_quantity, product_images, product_variants(stock_quantity)",
      )
      .order(order.column, { ascending: order.ascending })
      .limit(limit);

    if (term) request = request.ilike("name", `%${term}%`);
    if (minPrice !== undefined) request = request.gte("price", minPrice);
    if (maxPrice !== undefined) request = request.lte("price", maxPrice);

    const { data, error } = await request;
    if (error) return { error: error.message };

    // `query` and `sort` are what was actually searched, for the chat's
    // "Found 3 products…" line. A product with sizes or colours keeps its
    // stock on each variant, and products.stock_quantity is ignored for it.
    return {
      query: term,
      sort,
      products: data.map(({ product_variants, ...product }) => ({
        ...product,
        stock_quantity:
          product_variants.length > 0
            ? product_variants.reduce((sum, v) => sum + v.stock_quantity, 0)
            : product.stock_quantity,
      })),
    };
  },
});

export const searchCollections = tool({
  description:
    "Search curated collections by name. Use this when the user asks about a themed collection, a seasonal drop, or wants a curated set of products rather than a single item.",
  inputSchema: z.object({
    query: z.string().optional().describe(QUERY_DESCRIPTION),
    limit: z.number().min(1).max(10).default(5),
  }),
  execute: async ({ query, limit }) => {
    let request = supabase
      .from("collections")
      .select("id, slug, name, description, display_image")
      .limit(limit);

    const term = keyword(query);
    if (term) request = request.ilike("name", `%${term}%`);

    const { data, error } = await request;
    if (error) return { error: error.message };
    return { query: term, collections: data };
  },
});

export const searchEvents = tool({
  description:
    "Search upcoming fashion events by name. Use this when the user asks about events, shows, or things happening soon. Only returns events that haven't started yet.",
  inputSchema: z.object({
    query: z.string().optional().describe(QUERY_DESCRIPTION),
    limit: z.number().min(1).max(10).default(5),
  }),
  execute: async ({ query, limit }) => {
    let request = supabase
      .from("events")
      .select(
        "id, slug, title, description, start_date, location, is_virtual, admission_price, display_image"
      )
      .gte("start_date", new Date().toISOString())
      .order("start_date", { ascending: true })
      .limit(limit);

    const term = keyword(query);
    if (term) request = request.ilike("title", `%${term}%`);

    const { data, error } = await request;
    if (error) return { error: error.message };
    return { query: term, events: data };
  },
});

export const searchBrands = tool({
  description:
    "Search brands by name. Use this when the user asks about a specific brand or wants to discover brands on the platform.",
  inputSchema: z.object({
    query: z.string().optional().describe(QUERY_DESCRIPTION),
    limit: z.number().min(1).max(10).default(5),
  }),
  execute: async ({ query, limit }) => {
    let request = supabase
      .from("brands")
      .select("id, name, description, location, profile_picture")
      .limit(limit);

    const term = keyword(query);
    if (term) request = request.ilike("name", `%${term}%`);

    const { data, error } = await request;
    if (error) return { error: error.message };
    return { query: term, brands: data };
  },
});

export const butlerTools = {
  searchProducts,
  searchCollections,
  searchEvents,
  searchBrands,
};
