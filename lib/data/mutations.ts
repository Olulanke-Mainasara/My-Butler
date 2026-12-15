import { SupabaseClient } from "@supabase/supabase-js";
import { getStoragePathFromPublicUrl, getURL, newId } from "@/lib/utils";
import type { VariantInput } from "@/types/system-types/ProductVariant";
import { planVariantWrites } from "@/lib/data/variant-writes";
import { CHAT_IMAGES_BUCKET } from "@/lib/chat/images";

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

/**
 * Deletes a chat and, given the owner's id, the photos shared in it
 * (stored under "<user id>/<chat id>/" in the chat-images bucket). The
 * photos go only after the row does, and failing to remove them doesn't
 * fail the delete: an orphaned file is invisible, a chat that won't delete
 * is not.
 */
export const deleteChat = async (
  client: SupabaseClient,
  chatId: string,
  userId?: string,
) => {
  const result = await client.from("chats").delete().eq("id", chatId);

  if (!result.error && userId) {
    const folder = `${userId}/${chatId}`;
    const { data: files } = await client.storage
      .from(CHAT_IMAGES_BUCKET)
      .list(folder, { limit: 100 });
    if (files?.length) {
      await client.storage
        .from(CHAT_IMAGES_BUCKET)
        .remove(files.map((file) => `${folder}/${file.name}`));
    }
  }

  return result;
};

// Storage bucket for camera photos. Note the hyphen: the database table that
// tracks them is `camera_pictures`, with an underscore, and mixing the two up
// left orphaned files in storage.
export const CAMERA_PICTURES_BUCKET = "camera-pictures";

/**
 * Saves a photo to the signed-in customer's gallery: the file goes to the
 * camera-pictures bucket under their id, then a camera_pictures row points
 * at it (its id is the storage object's id). If the row can't be written,
 * the file is removed again so nothing is left half-saved. Throws on error.
 */
export async function savePhotoToGallery(
  client: SupabaseClient,
  userId: string,
  photo: Blob,
) {
  const { data, error } = await client.storage
    .from(CAMERA_PICTURES_BUCKET)
    .upload(`${userId}/${newId()}.jpg`, photo, {
      contentType: "image/jpeg",
      cacheControl: "31536000",
    });
  if (error) throw error;

  const { data: urlData } = client.storage
    .from(CAMERA_PICTURES_BUCKET)
    .getPublicUrl(data.path);

  const { error: insertError } = await client.from("camera_pictures").insert({
    id: data.id,
    image_url: urlData.publicUrl,
    full_path: data.fullPath,
    path: data.path,
  });

  if (insertError) {
    await client.storage.from(CAMERA_PICTURES_BUCKET).remove([data.path]);
    throw insertError;
  }
}

/**
 * Deletes a gallery photo. Removing the file also removes its
 * camera_pictures row (the row's foreign key cascades).
 *
 * Storage answers a delete it wasn't allowed to make with an empty list,
 * not an error, so an empty list is treated as a failure too. Before, both
 * cases came back as "deleted".
 */
export const deleteImage = async (
  client: SupabaseClient,
  imagePath: string,
) => {
  const { data, error } = await client.storage
    .from(CAMERA_PICTURES_BUCKET)
    .remove([imagePath]);
  if (error) throw error;
  if (!data?.length) throw new Error("The photo could not be deleted.");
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

/** A sale (or another tab) changed stock after the edit form loaded it. */
export class StockChangedError extends Error {}

/**
 * Saves a product's variants as the brand edited them: variants not in
 * `rows` are deleted (their cart rows go with them; order lines keep their
 * label), new rows are inserted, and existing rows are updated. Stock is
 * only written where the brand changed it, and only if it still holds the
 * value `loaded` had, so a sale made while the form was open isn't undone.
 */
export async function saveProductVariants(
  client: SupabaseClient,
  productId: string,
  rows: VariantInput[],
  loaded: { id: string; stock_quantity: number }[] = [],
): Promise<void> {
  const plan = planVariantWrites(loaded, rows, newId);
  const now = new Date().toISOString();

  if (plan.deleteIds.length > 0) {
    const { error } = await client
      .from("product_variants")
      .delete()
      .eq("product_id", productId)
      .in("id", plan.deleteIds);
    if (error) throw error;
  }

  if (plan.inserts.length > 0) {
    const { error } = await client
      .from("product_variants")
      .insert(plan.inserts.map((row) => ({ ...row, product_id: productId, updated_at: now })));
    if (error) throw error;
  }

  for (const update of plan.updates) {
    const { error } = await client
      .from("product_variants")
      .update({ ...update.fields, updated_at: now })
      .eq("id", update.id);
    if (error) throw error;
  }

  const changedSinceLoad: string[] = [];
  for (const change of plan.stockChanges) {
    const { data, error } = await client
      .from("product_variants")
      .update({ stock_quantity: change.to, updated_at: now })
      .eq("id", change.id)
      .eq("stock_quantity", change.from)
      .select("id");
    if (error) throw error;
    if (!data || data.length === 0) changedSinceLoad.push(change.id);
  }

  if (changedSinceLoad.length > 0) {
    throw new StockChangedError(
      "Stock changed since you opened this page, probably from a sale. Reload to see the latest before changing it.",
    );
  }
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

/** Admin: sets the commission Drape keeps on a brand's new orders, in percent. */
export function setBrandCommission(brandId: string, rate: number): Promise<{ rate: number }> {
  return postJson(`/api/admin/brands/${brandId}/commission`, { rate });
}
