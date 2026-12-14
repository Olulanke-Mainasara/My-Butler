import {
  convertToModelMessages,
  isStepCount,
  safeValidateUIMessages,
  streamText,
  type InferUITools,
  type UIMessage,
} from "ai";
import { google, type GoogleLanguageModelOptions } from "@ai-sdk/google";
import { butlerTools } from "./tools";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { MAX_CHAT_MESSAGE_CHARS } from "@/lib/chat/limits";

const SYSTEM_PROMPT = `You are Butler, the AI shopping assistant for Drape - a
fashion discovery and shopping platform where independent brands sell
products, run collections, and host events.

You have tools to search real products, collections, events, and brands on
the platform. Use them whenever the user asks for a recommendation, wants to
find something to buy or attend, or asks what's available - never invent
products, prices, or events. If a search comes back empty, say so plainly
instead of making something up.

Whenever you call a search tool, the app automatically renders the results
as clickable image cards right below your message - do not also list them
out or add markdown links for the same items, that would just duplicate
what's already shown. Just refer to items by name in your reply and give a
short, conversational reason for each recommendation; the cards are what
the user clicks through to view or buy.

Keep responses concise - a few recommendations with a short reason each
beats a long list.`;

// Caps on what one request can cost. Gemini bills every token of history
// sent with each message, so the history is trimmed, not just the reply.
const MAX_HISTORY_MESSAGES = 20;
const MAX_HISTORY_CHARS = 60_000; // across kept messages, tool results included
const MAX_THINKING_TOKENS = 1_024;
// Leaves room for a full reply on top of thinking, in case thinking tokens
// count toward the output cap.
const MAX_OUTPUT_TOKENS = 2_048;
const CHAT_RATE_LIMIT = { limit: 30, windowMs: 10 * 60 * 1000 };

type ButlerUIMessage = UIMessage<
  unknown,
  never,
  InferUITools<typeof butlerTools>
>;

// Error bodies are plain sentences: useChat surfaces the response text as
// the error message, and the chat UI shows it in a toast.
function textResponse(message: string, status: number, headers?: HeadersInit) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", ...headers },
  });
}

function textOf(message: ButlerUIMessage) {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
}

function trimHistory(messages: ButlerUIMessage[]): ButlerUIMessage[] {
  // Only user and assistant turns: a "system" message sent by the client
  // could override the system prompt above.
  const conversation = messages
    .filter((message) => message.role === "user" || message.role === "assistant")
    .slice(-MAX_HISTORY_MESSAGES);

  // Drop the oldest messages until the rest fits the character budget.
  let size = conversation.reduce(
    (total, message) => total + JSON.stringify(message.parts).length,
    0,
  );
  while (conversation.length > 1 && size > MAX_HISTORY_CHARS) {
    size -= JSON.stringify(conversation.shift()!.parts).length;
  }

  // Keep the history starting on a user turn after trimming.
  while (conversation.length > 1 && conversation[0].role !== "user") {
    conversation.shift();
  }

  return conversation;
}

export async function POST(req: Request) {
  // Only signed-in users can chat: without this, the route was an open
  // proxy to the Gemini key for anyone who found the URL.
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;

  if (!userId) {
    return textResponse("Please log in to chat with Butler.", 401);
  }

  const rateLimit = checkRateLimit(`chat:${userId}`, CHAT_RATE_LIMIT);
  if (!rateLimit.allowed) {
    return textResponse(
      "You're sending messages too quickly. Please wait a few minutes and try again.",
      429,
      { "Retry-After": String(rateLimit.retryAfterSeconds) },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return textResponse("That message couldn't be sent. Please try again.", 400);
  }

  // Checks message structure, and tool-call inputs against each tool's schema.
  const validated = await safeValidateUIMessages<ButlerUIMessage>({
    messages: (body as { messages?: unknown } | null)?.messages,
    tools: butlerTools,
  });
  if (!validated.success) {
    return textResponse("That message couldn't be sent. Please try again.", 400);
  }

  const messages = trimHistory(validated.data);
  const latest = messages.at(-1);

  if (!latest || latest.role !== "user") {
    return textResponse("That message couldn't be sent. Please try again.", 400);
  }

  if (textOf(latest).length > MAX_CHAT_MESSAGE_CHARS) {
    return textResponse(
      `Messages can be up to ${MAX_CHAT_MESSAGE_CHARS.toLocaleString()} characters. Please shorten yours and try again.`,
      413,
    );
  }

  try {
    const result = streamText({
      model: google("gemini-2.5-flash"),
      instructions: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
      tools: butlerTools,
      stopWhen: isStepCount(5),
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      providerOptions: {
        google: {
          thinkingConfig: { thinkingBudget: MAX_THINKING_TOKENS },
        } satisfies GoogleLanguageModelOptions,
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Chat API error:", error);
    return textResponse("Butler couldn't reply right now. Please try again.", 500);
  }
}
