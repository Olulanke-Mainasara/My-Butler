"use client";

import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTransitionRouter } from "next-view-transitions";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { Json } from "@/types/database.types";
import { toUIMessages } from "@/lib/chat/messages";
import { readPendingMessage } from "@/lib/chat/pending";
import { generateTitleFromUserMessage } from "./action";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/Shad-UI/message-scroller";
import { Skeleton } from "@/components/Shad-UI/skeleton";
import { ButlerMark } from "@/components/Custom-UI/Butler/ButlerMark";
import {
  ChatComposer,
  type ComposerMessage,
} from "../_components/chat-composer";
import {
  ChatMessage,
  ErrorRow,
  ThinkingRow,
  UnansweredRow,
} from "../_components/chat-message";

const MotionScrollerItem = motion.create(MessageScrollerItem);

// A sent message rises from the composer with a little give, like a
// bubble leaving the text box. Transform strings keep it on the GPU.
const SENT_INITIAL = { opacity: 0, transform: "translateY(18px) scale(0.96)" };
const SENT_ANIMATE = { opacity: 1, transform: "translateY(0px) scale(1)" };
const SENT_TRANSITION = { type: "spring", duration: 0.42, bounce: 0.2 } as const;

/**
 * /api/chat answers expected failures (signed out, rate limited, message
 * too long) with a plain sentence, which useChat passes through as the
 * error message. Anything else - a network failure, an HTML error page -
 * gets the generic line.
 */
function readableError(error: Error | undefined) {
  const message = error?.message?.trim();
  return message && message.length <= 200 && !message.startsWith("<")
    ? message
    : "Butler couldn’t reply just now. Please try again.";
}

export default function ChatComponent() {
  const pathname = usePathname();
  const chatId = pathname.split("/")[2];
  const router = useTransitionRouter();
  const queryClient = useQueryClient();
  const [isLoadingConversation, setIsLoadingConversation] = useState(true);
  // Messages loaded from a saved chat. They render in place; only messages
  // sent during this visit animate in.
  const [historyIds, setHistoryIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const hasStarted = useRef(false);
  // Whether this conversation has a row in `chats` yet, which decides insert
  // vs update. Guessing from `messages.length === 2` broke whenever the first
  // send failed and was retried: the count was off, so it "updated" a row
  // that didn't exist (0 rows, no error) and the chat was never saved.
  const isSavedRef = useRef(false);

  const saveConversation = useCallback(
    async (allMessages: UIMessage[]) => {
      const savedMessages = allMessages as unknown as Json[];

      if (!isSavedRef.current) {
        const firstUserMessage = allMessages.find(
          (message) => message.role === "user",
        );
        const chatTitle = firstUserMessage
          ? await generateTitleFromUserMessage(firstUserMessage)
          : "New conversation";

        const { error } = await supabase.from("chats").insert({
          id: chatId,
          title: chatTitle,
          messages: savedMessages,
        });

        if (error?.code === "42501") {
          toast.info("This conversation is not being saved.");
          return;
        }

        // 23505 (duplicate key): an earlier insert did land even though its
        // response never came back, so the row exists. Fall through to the
        // update below instead of failing.
        if (error && error.code !== "23505") {
          toast.error("Failed to save conversation.");
          return;
        }

        isSavedRef.current = true;

        queryClient.invalidateQueries({
          predicate: (query) =>
            Array.isArray(query.queryKey) && query.queryKey.includes("chats"),
        });

        if (!error) {
          queryClient.setQueryData([`chat:${chatId}`], {
            messages: allMessages,
          });
          return;
        }
      }

      const { error } = await supabase
        .from("chats")
        .update({ messages: savedMessages })
        .eq("id", chatId);

      if (error) {
        toast.error("Failed to save conversation.");
        return;
      }

      queryClient.setQueryData([`chat:${chatId}`], { messages: allMessages });
    },
    [chatId, queryClient],
  );

  const {
    status,
    messages,
    error,
    sendMessage,
    setMessages,
    stop,
    regenerate,
    clearError,
  } = useChat({
    id: chatId,
    // Batch streamed tokens into a render every 40ms instead of every chunk.
    throttle: 40,
    onFinish: ({ messages: allMessages, isError, isDisconnect }) => {
      // A failed request has nothing new to save; the next successful reply
      // saves the whole conversation, retried message included. A stopped
      // reply (isAbort) is saved: the person chose to keep what was there.
      if (isError || isDisconnect) return;
      void saveConversation(allMessages);
    },
    // Errors are shown in the thread (ErrorRow) with a way to retry.
  });

  // Start the conversation handed over by /butler, or open a saved one.
  useEffect(() => {
    if (!chatId) return;

    const start = async () => {
      const pending = readPendingMessage(chatId);
      if (pending) {
        setIsLoadingConversation(false);
        void sendMessage(
          pending.text
            ? { text: pending.text, files: pending.files }
            : { files: pending.files },
        );
        return;
      }

      const open = (loaded: UIMessage[]) => {
        isSavedRef.current = true;
        setHistoryIds(new Set(loaded.map((message) => message.id)));
        setMessages(loaded);
        setIsLoadingConversation(false);
      };

      const cachedChat = queryClient.getQueryData<{ messages: UIMessage[] }>([
        `chat:${chatId}`,
      ]);
      if (cachedChat?.messages?.length) {
        open(toUIMessages(cachedChat.messages));
        return;
      }

      const { data, error } = await supabase
        .from("chats")
        .select("messages")
        .eq("id", chatId)
        .maybeSingle();

      if (error || !data) {
        toast.error("Conversation not found.");
        router.replace("/butler");
        return;
      }

      // Older chats store { role, content } messages; convert them to the
      // parts-based shape the thread renders.
      const loaded = toUIMessages(data.messages);
      if (loaded.length === 0) {
        toast.error("Conversation is empty.");
        router.replace("/butler");
        return;
      }

      queryClient.setQueryData([`chat:${chatId}`], { messages: loaded });
      open(loaded);
    };

    // Started on the next tick, not straight away. In development React
    // mounts, unmounts and remounts every component once, and useChat
    // stops its request when unmounted: sending immediately had that first
    // request aborted (the chat saved with a title but no reply), and the
    // remount didn't send again. The test unmount now cancels this timer,
    // and the real mount sends once.
    const timer = setTimeout(() => {
      if (hasStarted.current) return;
      hasStarted.current = true;
      void start();
    }, 0);

    return () => clearTimeout(timer);
    // Runs once per chat: the page remounts when the chat id changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId]);

  const busy = status === "submitted" || status === "streaming";
  const lastMessage = messages.at(-1);
  const lastAssistantIndex = messages.findLastIndex(
    (message) => message.role === "assistant",
  );

  const handleSubmit = useCallback(
    ({ text, files }: ComposerMessage) => {
      if (busy) return;
      if (status === "error") clearError();
      void sendMessage(
        text ? { text, files } : { files },
      );
    },
    [busy, status, clearError, sendMessage],
  );

  const retry = useCallback(() => {
    clearError();
    void regenerate();
  }, [clearError, regenerate]);

  if (isLoadingConversation) {
    return <ConversationSkeleton />;
  }

  return (
    <div className="flex h-screen w-full flex-col pt-16">
      <MessageScrollerProvider
        autoScroll
        defaultScrollPosition="last-anchor"
        scrollPreviousItemPeek={56}
      >
        <MessageScroller className="flex-1">
          <MessageScrollerViewport>
            <MessageScrollerContent
              aria-busy={busy}
              className="mx-auto w-full max-w-3xl gap-10 px-4 pt-6 pb-10 md:px-6"
            >
              {messages.map((message, index) => {
                const live = !historyIds.has(message.id);
                const isUser = message.role === "user";
                return (
                  <MotionScrollerItem
                    key={message.id}
                    messageId={message.id}
                    scrollAnchor={isUser}
                    initial={isUser && live ? SENT_INITIAL : false}
                    animate={SENT_ANIMATE}
                    transition={SENT_TRANSITION}
                    style={{ transformOrigin: "100% 100%" }}
                  >
                    <ChatMessage
                      message={message}
                      streaming={
                        status === "streaming" && index === messages.length - 1
                      }
                      live={live}
                      isLast={index === lastAssistantIndex}
                      canRetry={!busy}
                      onRetry={retry}
                    />
                  </MotionScrollerItem>
                );
              })}

              {status === "submitted" && lastMessage?.role === "user" && (
                <MessageScrollerItem key="thinking">
                  <ThinkingRow />
                </MessageScrollerItem>
              )}

              {status === "error" && (
                <MessageScrollerItem key="error">
                  <ErrorRow message={readableError(error)} onRetry={retry} />
                </MessageScrollerItem>
              )}

              {/* The chat ends on a message Butler never answered (stopped
                  before it replied, or the tab closed): offer to ask again. */}
              {status === "ready" && lastMessage?.role === "user" && (
                <MessageScrollerItem key="unanswered">
                  <UnansweredRow onRetry={retry} />
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>

      <div className="px-3 pb-3 md:px-6 md:pb-5">
        <ChatComposer
          chatId={chatId}
          busy={busy}
          onSubmit={handleSubmit}
          onStop={stop}
          placeholder="Reply to Butler"
          className="mx-auto max-w-3xl"
        />
        <p className="mx-auto mt-2.5 max-w-3xl text-center text-xs text-neutral-500 dark:text-neutral-400">
          Butler can get things wrong, so check prices and sizes before you buy.
        </p>
      </div>
    </div>
  );
}

/**
 * Shaped like a conversation. It fades in after a short delay, so a chat
 * that opens quickly (from cache) never flashes it.
 */
function ConversationSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading conversation"
      className="flex h-screen w-full flex-col pt-16 opacity-0 animate-[fade-in_300ms_ease-out_150ms_forwards]"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-4 pt-6 md:px-6">
        <Skeleton className="ml-auto h-11 w-2/5 rounded-2xl" />
        <div className="flex gap-3">
          <ButlerMark size={26} thinking />
          <div className="flex flex-1 flex-col gap-3 pt-1">
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
            <div className="mt-2 flex gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="aspect-4/5 w-40 rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
        <Skeleton className="ml-auto h-11 w-1/3 rounded-2xl" />
      </div>
      <div className="px-3 pb-3 md:px-6 md:pb-5">
        <Skeleton className="mx-auto h-26 max-w-3xl rounded-[26px]" />
        <div className="h-7.5" />
      </div>
    </div>
  );
}
