"use client";

import { useEffect, useRef, useState } from "react";
import {
  getToolName,
  isFileUIPart,
  isTextUIPart,
  isToolUIPart,
  type DynamicToolUIPart,
  type ToolUIPart,
  type UIMessage,
} from "ai";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  Copy,
  RotateCcw,
  Search,
  SearchX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ButlerMark } from "@/components/Custom-UI/Butler/ButlerMark";
import {
  Message,
  MessageAvatar,
  MessageContent,
} from "@/components/Shad-UI/message";
import { Bubble, BubbleContent } from "@/components/Shad-UI/bubble";
import { Marker, MarkerContent, MarkerIcon } from "@/components/Shad-UI/marker";
import { Spinner } from "@/components/Shad-UI/spinner";
import { Markdown } from "../[chat]/markdown";
import {
  BrandResults,
  CollectionResults,
  EventResults,
  ProductResults,
} from "../[chat]/tool-result-cards";
import { ChatImage } from "./chat-image";

type Part = UIMessage["parts"][number];

const TOOLS: Record<
  string,
  { running: string; key: string; one: string; many: string }
> = {
  searchProducts: {
    running: "Searching products",
    key: "products",
    one: "product",
    many: "products",
  },
  searchCollections: {
    running: "Looking through collections",
    key: "collections",
    one: "collection",
    many: "collections",
  },
  searchEvents: {
    running: "Checking upcoming events",
    key: "events",
    one: "event",
    many: "events",
  },
  searchBrands: {
    running: "Looking up brands",
    key: "brands",
    one: "brand",
    many: "brands",
  },
};

/**
 * ` for “kaftan”`, or nothing when the search had no real keyword. Chats
 * saved before the search tools cleaned their input can still hold "*"
 * (the model's way of saying "everything"), so that's dropped here too.
 */
const quoted = (query: unknown) => {
  if (typeof query !== "string") return "";
  const cleaned = query.replace(/[*%]/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned || /^(all|any|anything|everything|items?|products?)$/i.test(cleaned)) {
    return "";
  }
  return ` for “${cleaned}”`;
};

const SORT_NOTE: Record<string, string> = {
  price_low_to_high: ", lowest price first",
  price_high_to_low: ", highest price first",
};

function textOf(message: UIMessage) {
  return message.parts
    .filter(isTextUIPart)
    .map((part) => part.text)
    .join("\n\n")
    .trim();
}

/** Parts that put something on screen, as opposed to step markers. */
function isVisible(part: Part) {
  return (isTextUIPart(part) && part.text.trim().length > 0) || isToolUIPart(part);
}

function ButlerAvatar({ thinking = false }: { thinking?: boolean }) {
  return (
    <MessageAvatar className="mt-0.5 min-w-0 self-start rounded-none">
      <ButlerMark size={26} thinking={thinking} />
    </MessageAvatar>
  );
}

// --- User -----------------------------------------------------------------

function UserMessage({ message }: { message: UIMessage }) {
  const images = message.parts
    .filter(isFileUIPart)
    .filter((part) => part.mediaType.startsWith("image/"));
  const text = textOf(message);

  return (
    <Message align="end">
      <MessageContent className="items-end">
        {images.length > 0 && (
          <div
            className={cn(
              "flex max-w-[85%] flex-wrap justify-end gap-2",
              images.length === 1 && "max-w-[min(85%,18rem)]",
            )}
          >
            {images.map((image, index) => (
              <ChatImage
                key={`${image.url}-${index}`}
                url={image.url}
                alt={image.filename || `Photo ${index + 1}`}
                className={
                  images.length === 1 ? "aspect-4/5 w-72 max-w-full" : "size-32 sm:size-36"
                }
              />
            ))}
          </div>
        )}
        {text && (
          <Bubble variant="default" align="end">
            <BubbleContent className="whitespace-pre-wrap">{text}</BubbleContent>
          </Bubble>
        )}
      </MessageContent>
    </Message>
  );
}

// --- Butler ---------------------------------------------------------------

function ToolPart({
  part,
  live,
  animate,
}: {
  part: ToolUIPart | DynamicToolUIPart;
  /** The reply is still coming in, so an unfinished search is running. */
  live: boolean;
  animate: boolean;
}) {
  const name = getToolName(part);
  const tool = TOOLS[name];
  if (!tool) return null;

  const input = (part.input ?? {}) as { query?: unknown; sort?: unknown };
  // Once the search has run, show the keyword it actually used.
  const searched =
    part.state === "output-available" &&
    part.output &&
    typeof part.output === "object" &&
    "query" in part.output
      ? (part.output as { query: unknown }).query
      : input.query;
  const query = quoted(searched);
  const sortNote = typeof input.sort === "string" ? (SORT_NOTE[input.sort] ?? "") : "";

  if (part.state === "input-streaming" || part.state === "input-available") {
    if (!live) return null;
    return (
      <Marker>
        <MarkerIcon>
          <Spinner className="size-3.5" />
        </MarkerIcon>
        <MarkerContent className="animate-pulse-soft">
          {tool.running}
          {query}…
        </MarkerContent>
      </Marker>
    );
  }

  const output = (part.state === "output-available" ? part.output : null) as
    | Record<string, unknown>
    | null;

  if (!output || "error" in output) {
    if (part.state !== "output-available" && part.state !== "output-error") {
      return null;
    }
    return (
      <Marker>
        <MarkerIcon>
          <AlertCircle />
        </MarkerIcon>
        <MarkerContent>
          Couldn’t search {tool.many} right now.
        </MarkerContent>
      </Marker>
    );
  }

  const results = Array.isArray(output[tool.key])
    ? (output[tool.key] as never[])
    : [];

  if (results.length === 0) {
    return (
      <Marker>
        <MarkerIcon>
          <SearchX />
        </MarkerIcon>
        <MarkerContent>
          No {tool.many} matched{query || " that"}.
        </MarkerContent>
      </Marker>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <Marker className={cn(animate && "animate-rise-in")}>
        <MarkerIcon>
          <Search />
        </MarkerIcon>
        <MarkerContent>
          Found {results.length} {results.length === 1 ? tool.one : tool.many}
          {query}
          {sortNote}
        </MarkerContent>
      </Marker>
      {name === "searchProducts" && <ProductResults products={results} animate={animate} />}
      {name === "searchCollections" && (
        <CollectionResults collections={results} animate={animate} />
      )}
      {name === "searchEvents" && <EventResults events={results} animate={animate} />}
      {name === "searchBrands" && <BrandResults brands={results} animate={animate} />}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timeout.current), []);

  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : "Copy reply"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          clearTimeout(timeout.current);
          timeout.current = setTimeout(() => setCopied(false), 1600);
        } catch {
          // Clipboard access can be refused; nothing useful to show.
        }
      }}
      className={actionClass}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={copied ? "copied" : "copy"}
          initial={{ opacity: 0, scale: 0.7, filter: "blur(3px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.7, filter: "blur(3px)" }}
          transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
          className="flex"
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

const actionClass =
  "inline-flex size-8 items-center justify-center rounded-full text-neutral-500 transition-[background-color,color,transform,scale] duration-150 ease-out hover:bg-neutral-200/70 hover:text-neutral-900 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white";

function AssistantMessage({
  message,
  streaming,
  live,
  isLast,
  canRetry,
  onRetry,
}: {
  message: UIMessage;
  streaming: boolean;
  live: boolean;
  isLast: boolean;
  canRetry: boolean;
  onRetry: () => void;
}) {
  const visible = message.parts.some(isVisible);
  const text = textOf(message);

  // Nothing to show yet: same look as the thinking row it replaces, so the
  // hand-over is invisible.
  if (!visible) {
    if (!streaming) return null;
    return <ThinkingRow />;
  }

  const lastTextIndex = message.parts.findLastIndex(isTextUIPart);

  return (
    <Message align="start">
      <ButlerAvatar thinking={streaming} />
      <MessageContent className="gap-4 pt-0.5 text-[15px] leading-7 text-neutral-900 dark:text-neutral-100">
        {message.parts.map((part, index) => {
          const key = `${message.id}-${index}`;

          if (isTextUIPart(part)) {
            if (!part.text.trim()) return null;
            return (
              <div key={key} className="min-w-0">
                <Markdown streaming={streaming && index === lastTextIndex}>
                  {part.text}
                </Markdown>
              </div>
            );
          }

          if (isToolUIPart(part)) {
            return <ToolPart key={key} part={part} live={streaming} animate={live} />;
          }

          return null;
        })}

        {!streaming && text && (
          <div
            className={cn(
              "-ml-2 -mt-2 flex items-center gap-0.5 transition-opacity duration-200",
              // Kept visible on the latest reply and on touch screens;
              // elsewhere it shows on hover so long threads stay calm.
              !isLast &&
                "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/message:opacity-100 [@media(hover:hover)]:focus-within:opacity-100",
            )}
          >
            <CopyButton text={text} />
            {isLast && canRetry && (
              <button
                type="button"
                aria-label="Retry"
                onClick={onRetry}
                className={cn(actionClass, "[&_svg]:transition-transform [&_svg]:duration-300 hover:[&_svg]:-rotate-45")}
              >
                <RotateCcw className="size-4" />
              </button>
            )}
          </div>
        )}
      </MessageContent>
    </Message>
  );
}

export function ChatMessage({
  message,
  streaming,
  live,
  isLast,
  canRetry,
  onRetry,
}: {
  message: UIMessage;
  /** This message is the reply being written right now. */
  streaming: boolean;
  /** Arrived during this visit (animates in), as opposed to loaded history. */
  live: boolean;
  isLast: boolean;
  canRetry: boolean;
  onRetry: () => void;
}) {
  if (message.role === "user") return <UserMessage message={message} />;
  if (message.role !== "assistant") return null;

  return (
    <AssistantMessage
      message={message}
      streaming={streaming}
      live={live}
      isLast={isLast}
      canRetry={canRetry}
      onRetry={onRetry}
    />
  );
}

// --- Status rows ----------------------------------------------------------

export function ThinkingRow() {
  return (
    <Message align="start" aria-label="Butler is thinking">
      <ButlerAvatar thinking />
      <MessageContent className="justify-center pt-0.5">
        <span className="animate-pulse-soft text-[15px] leading-7 text-neutral-500 dark:text-neutral-400">
          Thinking
        </span>
      </MessageContent>
    </Message>
  );
}

export function UnansweredRow({ onRetry }: { onRetry: () => void }) {
  return (
    // Fades in late, so the instant between sending and "Thinking" never
    // shows it.
    <Message
      align="start"
      className="opacity-0 animate-[fade-in_300ms_ease-out_600ms_forwards]"
    >
      <ButlerAvatar />
      <MessageContent className="items-start gap-2 pt-0.5">
        <span className="text-[15px] leading-7 text-neutral-500 dark:text-neutral-400">
          Butler hasn’t replied to this yet.
        </span>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-neutral-300 px-3 text-sm font-medium transition-[background-color,transform,scale] duration-150 ease-out hover:bg-neutral-200/60 active:scale-[0.97] dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          <RotateCcw className="size-3.5" />
          Get a reply
        </button>
      </MessageContent>
    </Message>
  );
}

export function ErrorRow({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Message align="start" role="alert">
      <ButlerAvatar />
      <MessageContent className="items-start gap-2 pt-0.5">
        <Bubble variant="destructive">
          <BubbleContent className="flex items-start gap-2 text-sm">
            <AlertCircle className="mt-1 size-4 shrink-0" />
            <span>{message}</span>
          </BubbleContent>
        </Bubble>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-neutral-300 px-3 text-sm font-medium transition-[background-color,transform,scale] duration-150 ease-out hover:bg-neutral-200/60 active:scale-[0.97] dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          <RotateCcw className="size-3.5" />
          Try again
        </button>
      </MessageContent>
    </Message>
  );
}
