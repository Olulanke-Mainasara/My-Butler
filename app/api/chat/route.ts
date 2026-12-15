import {
  convertToModelMessages,
  isStepCount,
  safeValidateUIMessages,
  smoothStream,
  streamText,
  type InferUITools,
  type UIMessage,
} from "ai";
import { google, type GoogleLanguageModelOptions } from "@ai-sdk/google";
import { butlerTools } from "./tools";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { MAX_CHAT_MESSAGE_CHARS } from "@/lib/chat/limits";
import {
  CHAT_IMAGES_BUCKET,
  MAX_IMAGES_PER_MESSAGE,
  chatImagePathFromUrl,
} from "@/lib/chat/images";

const SYSTEM_PROMPT = `You are Butler, the AI shopping assistant for Drape - a
fashion discovery and shopping platform where independent brands sell
products, run collections, and host events.

You have tools to search real products, collections, events, and brands on
the platform. Use them whenever the user asks for a recommendation, wants to
find something to buy or attend, or asks what's available - never invent
products, prices, or events. If a search comes back empty, say so plainly
instead of making something up.

Whenever you call a search tool, the app automatically shows the results
as clickable image cards in the chat - do not also list them out or add
markdown links for the same items, that would just duplicate what's
already shown. Just refer to items by name in your reply and give a short,
conversational reason for each recommendation; the cards are what the user
clicks through to view or buy.

The cards appear ABOVE your reply, because your searches run before you
write. If you point to them, say "above" or "the cards above" - never
"below" or "underneath".

People can attach photos: something they own, a piece they saw, or a look
they want. When they do, say briefly what you see in the clothes (garment,
colours, print such as ankara or adire, fabric, fit, occasion), then search
for similar pieces on Drape. The product search matches names only, so
search with one or two plain keywords (for example "kaftan" or "dress"),
not a long description, and try another keyword if the first finds
nothing. Talk about the clothes, never the person's body or looks.

Keep responses concise - a few recommendations with a short reason each
beats a long list.

STRICT FORMATTING RULE, NO EXCEPTIONS: never write two hyphens in a row
("--") anywhere in a reply. That includes dashes between words or clauses,
dividers or horizontal rules ("---"), list markers, ranges, sign-offs and
code. Where you would reach for a dash, use a comma, a colon or a full stop
instead, or start a new sentence. Check your reply for "--" before you send
it and rewrite any sentence that has one.`;

// Caps on what one request can cost. Gemini bills every token of history
// sent with each message, so the history is trimmed, not just the reply.
const MAX_HISTORY_MESSAGES = 20;
const MAX_HISTORY_CHARS = 60_000; // across kept messages, tool results included
const MAX_THINKING_TOKENS = 1_024;
// Leaves room for a full reply on top of thinking, in case thinking tokens
// count toward the output cap.
const MAX_OUTPUT_TOKENS = 2_048;
const CHAT_RATE_LIMIT = { limit: 30, windowMs: 10 * 60 * 1000 };
// Photos the model actually sees per request, newest first. Each one costs
// as much as a few hundred words, and the history is re-sent with every
// message, so older photos are swapped for a short note instead.
const MAX_IMAGES_SENT = 4;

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

type ButlerPart = ButlerUIMessage["parts"][number];
type FilePart = Extract<ButlerPart, { type: "file" }>;

/** The storage path of a photo this user uploaded, or null for anything else. */
function ownImagePath(part: FilePart, userId: string) {
  if (!part.mediaType.startsWith("image/")) return null;
  const path = chatImagePathFromUrl(part.url);
  return path?.startsWith(`${userId}/`) ? path : null;
}

/**
 * Swaps chat photo URLs for the image data the model reads. Only photos the
 * caller uploaded to the chat-images bucket are accepted, and they're read
 * with the caller's session, so a crafted URL can't make the server fetch
 * anything else (no SSRF, no reading other people's files). Any other file
 * part is dropped. Only the newest MAX_IMAGES_SENT photos are sent.
 */
async function inlineImages(
  messages: ButlerUIMessage[],
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<ButlerUIMessage[]> {
  const selected = new Map<string, string>(); // url -> storage path
  for (let i = messages.length - 1; i >= 0 && selected.size < MAX_IMAGES_SENT; i--) {
    if (messages[i].role !== "user") continue;
    for (const part of messages[i].parts) {
      if (part.type !== "file" || selected.size >= MAX_IMAGES_SENT) continue;
      const path = ownImagePath(part, userId);
      if (path && !selected.has(part.url)) selected.set(part.url, path);
    }
  }

  const inlined = new Map<string, string>(); // url -> data URL
  await Promise.all(
    [...selected].map(async ([url, path]) => {
      const { data, error } = await supabase.storage
        .from(CHAT_IMAGES_BUCKET)
        .download(path);
      if (error || !data) return;
      const base64 = Buffer.from(await data.arrayBuffer()).toString("base64");
      inlined.set(url, `data:${data.type || "image/jpeg"};base64,${base64}`);
    }),
  );

  return messages.map((message) => ({
    ...message,
    parts: message.parts.flatMap((part): ButlerPart[] => {
      if (part.type !== "file") return [part];
      if (message.role !== "user" || !ownImagePath(part, userId)) return [];

      const data = inlined.get(part.url);
      if (data) return [{ ...part, url: data }];
      return [
        {
          type: "text",
          text: selected.has(part.url)
            ? "[A photo the person shared here could not be loaded.]"
            : "[The person shared a photo here earlier.]",
        },
      ];
    }),
  }));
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

  const latestFiles = latest.parts.filter(
    (part): part is FilePart => part.type === "file",
  );
  if (latestFiles.some((part) => !ownImagePath(part, userId))) {
    return textResponse("That photo couldn't be sent. Please attach it again.", 400);
  }
  if (latestFiles.length > MAX_IMAGES_PER_MESSAGE) {
    return textResponse(
      `You can send up to ${MAX_IMAGES_PER_MESSAGE} photos in one message.`,
      413,
    );
  }
  if (!textOf(latest).trim() && latestFiles.length === 0) {
    return textResponse("That message couldn't be sent. Please try again.", 400);
  }

  try {
    const withImages = await inlineImages(messages, supabase, userId);

    const result = streamText({
      model: google("gemini-2.5-flash"),
      instructions: SYSTEM_PROMPT,
      // A reply stopped mid-search leaves a tool call with no result in the
      // history; skip it rather than reject the whole next message.
      messages: await convertToModelMessages(withImages, {
        ignoreIncompleteToolCalls: true,
      }),
      // Releases the reply word by word at an even pace instead of in
      // uneven network-sized bursts, which the chat fades in word by word.
      experimental_transform: smoothStream({ chunking: "word" }),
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
