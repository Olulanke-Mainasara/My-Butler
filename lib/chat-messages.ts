import type { UIMessage } from "@ai-sdk/react";

type StoredMessage = {
  id?: unknown;
  role?: unknown;
  parts?: unknown;
  content?: unknown;
};

const ROLES = new Set(["user", "assistant", "system"]);

/**
 * Turns a chat's stored `messages` JSON into the messages useChat renders.
 *
 * Chats saved before the AI SDK upgrade (and older seed data) store each
 * message as `{ role, content }`, with no `id` and no `parts`. The chat UI
 * renders `message.parts`, so those crashed the page on load. They're
 * converted to a single text part here; messages already in today's shape
 * pass through unchanged. Anything that isn't a message is dropped.
 */
export function toUIMessages(stored: unknown): UIMessage[] {
  if (!Array.isArray(stored)) return [];

  return stored.flatMap((raw, index): UIMessage[] => {
    if (!raw || typeof raw !== "object") return [];
    const message = raw as StoredMessage;
    if (typeof message.role !== "string" || !ROLES.has(message.role)) return [];

    const role = message.role as UIMessage["role"];
    const id =
      typeof message.id === "string" && message.id ? message.id : `stored-${index}`;

    if (Array.isArray(message.parts)) {
      return [{ ...(raw as UIMessage), id, role, parts: message.parts }];
    }

    const text = typeof message.content === "string" ? message.content : "";
    return [{ id, role, parts: text ? [{ type: "text", text }] : [] }];
  });
}
