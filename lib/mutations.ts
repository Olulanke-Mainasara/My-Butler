import { SupabaseClient } from "@supabase/supabase-js";
import { getStoragePathFromPublicUrl, getURL, newId } from "@/lib/utils";
import type { VariantInput } from "@/types/system-types/ProductVariant";

/**
 * Where signup confirmation links send people. app/auth/confirm/route.ts
 * creates the session on the server and then sends brands to their
 * dashboard and customers to the "email verified" page.
 */
export function getEmailConfirmRedirect() {
  return `${getURL()}auth/confirm`;
}

/** Sends a fresh signup confirmation email (e.g. after a link expired). */
export async function resendSignupConfirmation(
  client: SupabaseClient,
  email: string,
) {
  return client.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: getEmailConfirmRedirect() },
  });
}

/**
 * Best-effort delete of a profile picture file, given its public URL.
 * URLs outside the avatars bucket (a Google profile photo, a placeholder)
 * are ignored. Failures are only logged: a stray file in storage is better
 * than blocking the user on cleanup.
 */
export async function removeAvatar(client: SupabaseClient, publicUrl: string) {
  const path = getStoragePathFromPublicUrl(publicUrl, "avatars");
  if (!path) return;

  const { error } = await client.storage.from("avatars").remove([path]);
  if (error) {
    console.error("Failed to delete old profile picture:", error);
  }
}

export async function toggleBookmark(
  client: SupabaseClient,
  target_type: string,
  target_id: string
) {
  const { data, error } = await client.rpc("toggle_bookmark", {
    _target_type: target_type,
    _target_id: target_id,
  });

  if (error) {
    throw error;
  }

  return data as "added" | "removed";
}

export async function updateCustomerProfile(
  client: SupabaseClient,
  details: {
    supabase_user_id: string;
    display_name: string;
    profile_picture: string;
    email: string;
    location: string;
  }
) {
  const { error } = await client.rpc("update_customer_details", {
    _supabase_user_id: details.supabase_user_id,
    _display_name: details.display_name,
    _profile_picture: details.profile_picture,
    _email: details.email,
    _location: details.location,
  });

  if (error) {
    throw error;
  }
}

export async function updateBrandProfile(
  client: SupabaseClient,
  details: {
    supabase_user_id: string;
    name: string;
    email: string;
    location: string;
    url: string;
    contact: string;
    description: string;
    profile_picture: string;
  }
) {
  const { error } = await client.rpc("update_brand_details", {
    _supabase_user_id: details.supabase_user_id,
    _name: details.name,
    _email: details.email,
    _location: details.location,
    _url: details.url,
    _contact: details.contact,
    _description: details.description,
    _profile_picture: details.profile_picture,
  });

  if (error) {
    throw error;
  }
}

export async function toggleCart(
  client: SupabaseClient,
  item_id: string,
  quantity: number,
  item_type: string,
  variant_id?: string | null,
): Promise<"added" | "removed"> {
  const { data, error } = await client.rpc("toggle_cart", {
    _item_id: item_id,
    _quantity: quantity,
    _item_type: item_type,
    _variant_id: variant_id ?? null,
  });

  if (error) {
    throw error;
  }

  return data as "added" | "removed";
}

/** Moves a brand's own order line on: pending -> shipped -> delivered. */
export async function updateOrderItemStatus(
  client: SupabaseClient,
  itemId: string,
  status: "shipped" | "delivered",
): Promise<void> {
  const { error } = await client.rpc("update_order_item_status", {
    _item_id: itemId,
    _status: status,
  });

  if (error) {
    throw error;
  }
}

/**
 * Cancels unshipped lines of one order that the brand can't fulfil. Returns
 * the id of the refund an admin then approves.
 */
export async function cancelOrderItems(
  client: SupabaseClient,
  itemIds: string[],
): Promise<string> {
  const { data, error } = await client.rpc("cancel_order_items", {
    _item_ids: itemIds,
  });

  if (error) {
    throw error;
  }

  return data as string;
}

/** Sets the signed-in brand's flat delivery fee, in naira. */
export async function setBrandDeliveryFee(
  client: SupabaseClient,
  fee: number,
): Promise<void> {
  const { error } = await client.rpc("set_brand_delivery_fee", { _fee: fee });

  if (error) {
    throw error;
  }
}

export const deleteChat = async (client: SupabaseClient, chatId: string) => {
  return client.from("chats").delete().eq("id", chatId);
};

// Storage bucket for camera photos. Note the hyphen: the database table that
// tracks them is `camera_pictures`, with an underscore, and mixing the two up
// left orphaned files in storage.
export const CAMERA_PICTURES_BUCKET = "camera-pictures";

export const deleteImage = async (
  client: SupabaseClient,
  imagePath: string
) => {
  return client.storage.from(CAMERA_PICTURES_BUCKET).remove([imagePath]);
};

export async function submitReview(
  client: SupabaseClient,
  review: {
    product_id: string;
    user_id: string;
    reviewer_name: string;
    rating: number;
    review_text: string;
  }
) {
  const { error } = await client
    .from("reviews")
    .upsert(review, { onConflict: "product_id,user_id" });

  if (error) {
    throw error;
  }
}

export async function updateBrandStatus(
  client: SupabaseClient,
  brandId: string,
  status: "pending" | "approved" | "rejected"
) {
  const { error } = await client.rpc("update_brand_status", {
    _brand_id: brandId,
    _status: status,
  });

  if (error) {
    throw error;
  }
}

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error ?? "Something went wrong. Try again.");
  }
  return body as T;
}

/** Looks a payout account up on Paystack and returns the holder's name. */
export function resolvePayoutAccount(account: {
  bankCode: string;
  accountNumber: string;
}): Promise<{ accountName: string }> {
  return postJson("/api/brand/payouts/resolve", account);
}

/** Connects or changes the signed-in brand's payout bank account. */
export function savePayoutAccount(account: {
  bankCode: string;
  accountNumber: string;
}): Promise<{ bankName: string; accountName: string; accountLast4: string }> {
  return postJson("/api/brand/payouts", account);
}

/**
 * Replaces a product's variants with `rows`: variants not in `rows` are
 * deleted (their cart rows go with them; order lines keep their label), then
 * the rows are inserted or updated.
 */
export async function saveProductVariants(
  client: SupabaseClient,
  productId: string,
  rows: VariantInput[],
): Promise<void> {
  const keepIds = rows.flatMap((row) => (row.id ? [row.id] : []));

  let removal = client.from("product_variants").delete().eq("product_id", productId);
  if (keepIds.length > 0) {
    removal = removal.not("id", "in", `(${keepIds.join(",")})`);
  }
  const { error: removeError } = await removal;
  if (removeError) throw removeError;

  if (rows.length === 0) return;

  const now = new Date().toISOString();
  const { error } = await client.from("product_variants").upsert(
    rows.map((row) => ({
      id: row.id ?? newId(),
      product_id: productId,
      size: row.size,
      color: row.color,
      sku: row.sku,
      stock_quantity: row.stock_quantity,
      price_override: row.price_override,
      updated_at: now,
    })),
  );
  if (error) throw error;
}

/**
 * Starts a Paystack payment for the signed-in customer's cart. Returns the
 * Paystack page to go to, or (when an earlier payment turned out to have
 * gone through) the order to show instead.
 */
export function startCheckout(address: unknown): Promise<{ url?: string; redirect?: string }> {
  return postJson("/api/checkout", { address });
}

/** Admin: sends a refund waiting for approval to Paystack. */
export function approveRefundRequest(refundId: string): Promise<{ ok: true }> {
  return postJson(`/api/admin/refunds/${refundId}/approve`, {});
}

/** Admin: refunds an order held for review in full. */
export function refundOrderInFull(orderId: string): Promise<{ ok: true }> {
  return postJson(`/api/admin/orders/${orderId}/refund`, {});
}

/** Admin: an order held for review turned out fine. */
export function markOrderReviewed(orderId: string): Promise<{ ok: true }> {
  return postJson(`/api/admin/orders/${orderId}/reviewed`, {});
}
