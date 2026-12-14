// Images people attach in Butler chats. Shared by the browser (upload,
// display) and the server (/api/chat, /api/butler/images).
//
// The bucket is private: these are often photos of the person themselves.
// Files live at "<user id>/<chat id>/<file id>.jpg" and are read back
// through /api/butler/images/<path>, which checks who is asking. That URL is
// what a message's file part stores, so it never expires and never points
// anywhere but our own storage.

export const CHAT_IMAGES_BUCKET = "chat-images";

/** Most images one message can carry. */
export const MAX_IMAGES_PER_MESSAGE = 4;

/** Images are resized to fit this box (in px) before upload. */
export const CHAT_IMAGE_MAX_DIMENSION = 1280;

export const CHAT_IMAGE_MEDIA_TYPE = "image/jpeg";

const CHAT_IMAGE_ROUTE = "/api/butler/images/";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const CHAT_IMAGE_PATH = new RegExp(`^${UUID}/${UUID}/${UUID}\\.jpg$`, "i");

export function isChatImagePath(path: string): boolean {
  return CHAT_IMAGE_PATH.test(path);
}

export function chatImagePath(userId: string, chatId: string, fileId: string) {
  return `${userId}/${chatId}/${fileId}.jpg`;
}

export function chatImageUrl(path: string): string {
  return `${CHAT_IMAGE_ROUTE}${path}`;
}

/** The storage path behind a chat image URL, or null for any other URL. */
export function chatImagePathFromUrl(url: string): string | null {
  if (!url.startsWith(CHAT_IMAGE_ROUTE)) return null;
  const path = url.slice(CHAT_IMAGE_ROUTE.length);
  return isChatImagePath(path) ? path : null;
}

// Object URLs of images this tab uploaded, by their chat image URL. A
// message that was just sent shows its photos from memory straight away
// instead of waiting for them to come back from the server.
const localPreviews = new Map<string, string>();

export function rememberLocalPreview(url: string, objectUrl: string) {
  localPreviews.set(url, objectUrl);
}

export function localPreviewFor(url: string): string | undefined {
  return localPreviews.get(url);
}
