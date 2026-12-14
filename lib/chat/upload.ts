import type { FileUIPart } from "ai";
import { supabase } from "@/lib/supabase/client";
import { newId } from "@/lib/utils";
import { compressImage } from "@/lib/chat/compress-image";
import {
  CHAT_IMAGES_BUCKET,
  CHAT_IMAGE_MAX_DIMENSION,
  CHAT_IMAGE_MEDIA_TYPE,
  chatImagePath,
  chatImageUrl,
  rememberLocalPreview,
} from "@/lib/chat/images";

/** The photo couldn't be decoded (an unsupported format, or not an image). */
export class ChatImageReadError extends Error {}

/**
 * Shrinks a photo and uploads it to the private chat-images bucket, under
 * the chat it belongs to. Returns its storage path. Used by the Butler
 * composer and by the camera's "Ask Butler".
 */
export async function uploadChatImage({
  image,
  userId,
  chatId,
}: {
  image: Blob;
  userId: string;
  chatId: string;
}): Promise<string> {
  let blob: Blob;
  try {
    blob = await compressImage(image, CHAT_IMAGE_MAX_DIMENSION);
  } catch (error) {
    throw new ChatImageReadError(
      error instanceof Error ? error.message : "Could not read the image.",
    );
  }

  const path = chatImagePath(userId, chatId, newId());
  const { error } = await supabase.storage
    .from(CHAT_IMAGES_BUCKET)
    .upload(path, blob, {
      contentType: CHAT_IMAGE_MEDIA_TYPE,
      cacheControl: "31536000",
    });

  if (error) throw error;
  return path;
}

/**
 * The message file part for an uploaded chat photo. Passing the object URL
 * the photo was shown from lets the sent message display it straight away.
 */
export function chatImageFilePart(
  path: string,
  filename: string,
  previewUrl?: string,
): FileUIPart {
  const url = chatImageUrl(path);
  if (previewUrl) rememberLocalPreview(url, previewUrl);
  return { type: "file", mediaType: CHAT_IMAGE_MEDIA_TYPE, filename, url };
}
