import type { FileUIPart } from "ai";
import { chatImagePathFromUrl } from "@/lib/chat/images";

// The first message of a new chat is written on /butler and sent from
// /butler/<id> once that page opens. It waits in sessionStorage under the
// chat's own id, so it can only ever start that one chat, in this tab.

export type PendingMessage = { text: string; files: FileUIPart[] };

const keyFor = (chatId: string) => `butler:pending:${chatId}`;

export function savePendingMessage(chatId: string, message: PendingMessage) {
  sessionStorage.setItem(keyFor(chatId), JSON.stringify(message));
}

/** Reads and clears the pending message, or returns null if there isn't one. */
export function readPendingMessage(chatId: string): PendingMessage | null {
  const key = keyFor(chatId);
  const raw = sessionStorage.getItem(key);
  if (raw === null) return null;
  sessionStorage.removeItem(key);

  try {
    const parsed = JSON.parse(raw) as Partial<PendingMessage>;
    const text = typeof parsed.text === "string" ? parsed.text : "";
    const files = Array.isArray(parsed.files)
      ? parsed.files.filter(
          (file): file is FileUIPart =>
            file?.type === "file" &&
            typeof file.url === "string" &&
            chatImagePathFromUrl(file.url) !== null,
        )
      : [];
    return text || files.length ? { text, files } : null;
  } catch {
    return null;
  }
}
