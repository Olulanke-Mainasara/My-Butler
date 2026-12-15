import { supabase } from "@/lib/supabase/client";

// Customer Profile
export const getCustomerProfile = (userId: string) => {
  return supabase
    .from("customers")
    .select(
      "id, first_name, last_name, display_name, email, location, phone_no, profile_picture, supabase_user_id, created_at, updated_at",
    )
    .eq("id", userId)
    .single();
};

// Customers (admin)
export const getAllCustomers = (params: PageParams = {}) => {
  return paginate(supabase.from("customers").select("*"), params);
};

// Brand Profile
export const getBrandProfile = (userId: string) => {
  return supabase
    .from("brands")
    .select(
      "id, name, description, contact, email, location, profile_picture, supabase_user_id, url, status, delivery_fee, payouts_ready, banner_image, created_at, updated_at",
    )
    .eq("id", userId)
    .single();
};

// Brand payout details: readable only by the owning brand and admins (RLS).
export const getBrandPayout = (brandId: string) => {
  return supabase
    .from("brand_payouts")
    .select(
      "brand_id, bank_code, bank_name, account_number, account_name, subaccount_code, commission_rate, created_at, updated_at",
    )
    .eq("brand_id", brandId)
    .maybeSingle();
};

// Cart Items
export const getCartItems = (userId: string) => {
  return supabase
    .from("cart")
    .select(
      "id, user_id, item_id, item_type, quantity, added_at, updated_at, variant_id",
    )
    .eq("user_id", userId);
};

export const getProductsByIds = (productIds: string[]) => {
  return supabase.from("products").select("*").in("id", productIds);
};

// Notifications. Brands' notifications carry brand_id (user_id points at
// customers), so a brand account reads by brand_id.
export const getNotifications = (userId: string, isBrand: boolean = false) => {
  return supabase
    .from("notifications")
    .select("id, user_id, title, message, type, is_read, created_at, brand_id")
    .eq(isBrand ? "brand_id" : "user_id", userId)
    .order("created_at", { ascending: false });
};

// Bookmarks
export const getBookmarks = (userId: string) => {
  return supabase
    .from("bookmarks")
    .select("id, user_id, target_id, target_type, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
};

export const getBookmarkedItems = (
  bookmarkIds: string[],
  targetType: "products" | "collections" | "news" | "events",
) => {
  return supabase.from(targetType).select("*").in("id", bookmarkIds);
};

// Images
// Newest first: the camera's gallery button shows the latest photo.
export const getImages = (userId: string) =>
  supabase
    .from("camera_pictures")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

// Chats
export const getChats = (userId: string) => {
  // Newest first, like every chat app. Without an order the list came
  // back in whatever order Postgres happened to read it.
  return supabase
    .from("chats")
    .select("id,title")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
};

export const DEFAULT_PAGE_SIZE = 24;

export type PageParams = { page?: number; pageSize?: number };

// Applies `.range()` only when a pageSize is passed, so existing callers of
// getProducts()/getCollections()/etc. with no arguments keep fetching the
// full table (unpaginated) exactly as before.
function paginate<T extends { range: (from: number, to: number) => T }>(
  query: T,
  { page = 0, pageSize }: PageParams,
): T {
  if (!pageSize) return query;
  const from = page * pageSize;
  return query.range(from, from + pageSize - 1);
}

// Brands
export const getBrands = (params: PageParams = {}) => {
  return paginate(supabase.from("brands").select("*"), params);
};

// Exact (not estimated): an estimate comes from table statistics, which
// ignore RLS and would count brands still waiting for approval.
export const getPublicBrandsCount = () => {
  return supabase.from("brands").select("*", { count: "exact", head: true });
};

// Brands a shopper can filter the shop by: names and pictures only, A to Z.
// RLS already limits this to approved brands for everyone but admins.
export const getBrandOptions = () => {
  return supabase
    .from("brands")
    .select("id, name, profile_picture")
    .order("name", { ascending: true });
};

export const getBrand = (brandId: string) => {
  return supabase.from("brands").select("*").eq("id", brandId).single();
};

// Categories, in the order the homepage's "Shop by category" tiles show them.
export const getCategories = () => {
  return supabase
    .from("categories")
    .select("id, name, slug, description, sort_order, created_at, updated_at")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
};

// Collections
export const getCollections = (params: PageParams = {}) => {
  return paginate(supabase.from("collections").select("*"), params);
};

export const getCollection = (collectionId: string) => {
  return supabase
    .from("collections")
    .select("*, category_id (name)")
    .eq("id", collectionId)
    .single();
};

// getCollection() embeds category_id as a joined { name } object for
// display, which isn't usable as the numeric value an edit form needs to
// prefill its category <select>. This returns the plain row instead.
export const getCollectionForEdit = (collectionId: string) => {
  return supabase
    .from("collections")
    .select("*")
    .eq("id", collectionId)
    .single();
};

// Products
export const getProducts = (params: PageParams = {}) => {
  return paginate(supabase.from("products").select("*"), params);
};

export const getProduct = (productId: string) => {
  return supabase
    .from("products")
    .select("*, category_id (name)")
    .eq("id", productId)
    .single();
};

// See getCollectionForEdit — same problem, getProduct()'s embedded
// category_id isn't a number an edit form's <select> can use.
export const getProductForEdit = (productId: string) => {
  return supabase.from("products").select("*").eq("id", productId).single();
};

// A brand's own products for its dashboard, newest first, with what the
// product table and the overview show.
export const getBrandProducts = (brandId: string) => {
  return supabase
    .from("products")
    .select(
      "id, name, slug, price, stock_quantity, product_images, category_id, collection_id, free_shipping, rating, reviews_count, created_at",
    )
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false });
};

// Stock for every size and colour of a brand's products, for low-stock
// warnings. Products with variants sell from these, not the product's stock.
export const getBrandVariantStock = (brandId: string) => {
  return supabase
    .from("product_variants")
    .select("id, product_id, size, color, stock_quantity, products!inner(brand_id)")
    .eq("products.brand_id", brandId);
};

// Articles
export const getArticles = (params: PageParams = {}) => {
  return paginate(supabase.from("news").select("*"), params);
};

export const getArticle = (articleId: string) => {
  return supabase.from("news").select("*").eq("id", articleId).single();
};

// Events
export const getEvents = (params: PageParams = {}) => {
  return paginate(
    supabase
      .from("events")
      .select("*")
      .order("start_date", { ascending: true }),
    params,
  );
};

export const getEvent = (eventId: string) => {
  return supabase.from("events").select("*").eq("id", eventId).single();
};

// Orders
export const getOrder = (orderId: string) => {
  return supabase
    .from("orders")
    .select("*, order_items(*), refunds(*)")
    .eq("id", orderId)
    .single();
};

// A customer's paid orders, newest first, with a summary of each line.
export const getCustomerOrders = (customerId: string) => {
  return supabase
    .from("orders")
    .select(
      "id, created_at, paid_at, total_amount, status, order_items(id, product_id, brand_id, product_name, variant_label, quantity, status)",
    )
    .eq("customer_id", customerId)
    .eq("status", "paid")
    .order("created_at", { ascending: false });
};

// Order line items belonging to a brand, across all customers' orders.
// A brand's lines on paid orders, with what it needs to fulfil them.
export const getBrandOrderItems = (brandId: string) => {
  return supabase
    .from("order_items")
    .select("*, orders!inner(id, status, created_at, shipping_address, delivery_by_brand)")
    .eq("brand_id", brandId)
    .eq("orders.status", "paid")
    .order("created_at", { ascending: false });
};

// Reviews
export const getProductReviews = (productId: string) => {
  return supabase
    .from("reviews")
    .select(
      "id, product_id, user_id, rating, review_text, reviewer_name, created_at",
    )
    .eq("product_id", productId)
    .order("created_at", { ascending: false });
};

export const getMyReviewForProduct = (productId: string, userId: string) => {
  return supabase
    .from("reviews")
    .select(
      "id, product_id, user_id, rating, review_text, reviewer_name, created_at",
    )
    .eq("product_id", productId)
    .eq("user_id", userId)
    .maybeSingle();
};

// Admin
export const getIsAdmin = (userId: string) => {
  return supabase.from("admins").select("id").eq("id", userId).maybeSingle();
};

// The signed-in admin's row: a row at all means they're an admin, and its
// name and picture fill the dashboard's sidebar.
export const getAdminProfile = (userId: string) => {
  return supabase
    .from("admins")
    .select("id, full_name, email, profile_picture, created_at, updated_at")
    .eq("id", userId)
    .maybeSingle();
};

// Admin: every order, newest first, with its buyer and its lines.
export const getAdminOrders = () => {
  return supabase
    .from("orders")
    .select(
      "id, created_at, paid_at, status, subtotal_amount, delivery_amount, total_amount, amount_paid, review_reason, reviewed_at, customer_id, customers(display_name, email, profile_picture), order_items(id, brand_id, product_id, product_name, variant_label, quantity, unit_price, status, commission_amount, vendor_amount)",
    )
    .order("created_at", { ascending: false });
};

// Admin: what each paid order sent each brand, and what Drape kept.
export const getPaymentSplits = () => {
  return supabase
    .from("payment_splits")
    .select("id, order_id, brand_id, gross_amount, commission_amount, net_amount, delivery_amount, created_at")
    .order("created_at", { ascending: false });
};

// Admin: every brand's payout details and commission rate.
export const getAllBrandPayouts = () => {
  return supabase
    .from("brand_payouts")
    .select("brand_id, bank_name, account_number, account_name, commission_rate, updated_at");
};

// Admin: which brand each product belongs to, for per-brand counts.
export const getProductBrandIds = () => {
  return supabase.from("products").select("id, brand_id");
};

export const getPendingBrands = () => {
  return supabase
    .from("brands")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
};

// Nigerian banks for the payout form, from our own API route (Paystack's
// list, cached there for a day). Used with TanStack's useQuery directly.
export async function getPaystackBanks(): Promise<{ name: string; code: string }[]> {
  const response = await fetch("/api/paystack/banks");
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? "Couldn't load the bank list.");
  }
  return body.banks;
}

// Product variants (sizes and colours)
export const getProductVariants = (productId: string) => {
  return supabase
    .from("product_variants")
    .select("id, product_id, size, color, sku, stock_quantity, price_override, created_at, updated_at")
    .eq("product_id", productId)
    .order("created_at", { ascending: true });
};

export const getVariantsByIds = (ids: string[]) => {
  return supabase
    .from("product_variants")
    .select("id, product_id, size, color, sku, stock_quantity, price_override, created_at, updated_at")
    .in("id", ids);
};

// Whether brands are taking orders, and what they charge for delivery.
export const getBrandsByIds = (ids: string[]) => {
  return supabase.from("brands").select("id, name, delivery_fee, payouts_ready").in("id", ids);
};

// The customer's newest checkout that was started but not paid, if any.
export const getUnfinishedOrder = (customerId: string) => {
  return supabase
    .from("orders")
    .select("id, created_at")
    .eq("customer_id", customerId)
    .eq("status", "pending")
    .is("review_reason", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
};

// Admin: refunds waiting for approval, or that Paystack failed to send.
export const getRefundsToApprove = () => {
  return supabase
    .from("refunds")
    .select(
      "id, amount, reason, status, created_at, includes_delivery, brand_share_amount, orders(id, paystack_reference, customers(display_name)), brands(name)",
    )
    .in("status", ["to_approve", "failed"])
    .order("created_at", { ascending: true });
};

// Admin: payments held for review and not yet looked at.
export const getOrdersNeedingReview = () => {
  return supabase
    .from("orders")
    .select("id, created_at, status, total_amount, amount_paid, review_reason, customers(display_name)")
    .not("review_reason", "is", null)
    .is("reviewed_at", null)
    .order("created_at", { ascending: true });
};
