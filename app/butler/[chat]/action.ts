"use server";

import { generateText, type UIMessage } from "ai";
import { google, type GoogleLanguageModelOptions } from "@ai-sdk/google";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/server/rate-limit";

const MAX_TITLE_INPUT_CHARS = 1_000;
const MAX_TITLE_CHARS = 80;
const TITLE_RATE_LIMIT = { limit: 10, windowMs: 10 * 60 * 1000 };

/**
 * Server actions are public POST endpoints, so this checks the caller itself
 * rather than trusting the chat UI to only call it for signed-in users. It
 * never throws: when the model can't (or shouldn't) be called, it falls back
 * to the start of the message, so the conversation still gets saved.
 */
export async function generateTitleFromUserMessage(
  message: UIMessage,
): Promise<string> {
  const parts = Array.isArray(message?.parts) ? message.parts : [];
  const text = parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join(" ")
    .trim()
    .slice(0, MAX_TITLE_INPUT_CHARS);
  const sharedPhoto = parts.some((part) => part.type === "file");
  const fallbackTitle =
    text.slice(0, MAX_TITLE_CHARS) ||
    (sharedPhoto ? "Shared a photo" : "New conversation");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;

  if (!userId || !text) return fallbackTitle;
  if (!checkRateLimit(`chat-title:${userId}`, TITLE_RATE_LIMIT).allowed) {
    return fallbackTitle;
  }

  try {
    const { text: title } = await generateText({
      model: google("gemini-2.5-flash"),
      instructions: `\n
    - you will generate a short title based on the first message a user begins a conversation with
    - ensure it is not more than 80 characters long
    - the title should be a summary of the user's message
    - do not use quotes or colons`,
      prompt: text,
      maxOutputTokens: 60,
      providerOptions: {
        // A title doesn't need reasoning, and thinking tokens could use up
        // the small output budget and leave the title empty.
        google: {
          thinkingConfig: { thinkingBudget: 0 },
        } satisfies GoogleLanguageModelOptions,
      },
    });

    return title.trim().slice(0, MAX_TITLE_CHARS) || fallbackTitle;
  } catch (error) {
    console.error("Failed to generate chat title:", error);
    return fallbackTitle;
  }
}
