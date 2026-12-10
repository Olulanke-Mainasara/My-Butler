// Shared by the Butler chat inputs (as maxLength) and /api/chat (which
// rejects anything longer), so the UI never lets you type past the limit.
export const MAX_CHAT_MESSAGE_CHARS = 4_000;
