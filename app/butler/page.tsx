"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { Link, useTransitionRouter } from "next-view-transitions";
import { ArrowUpRight, Camera } from "lucide-react";
import { newId } from "@/lib/utils";
import { savePendingMessage } from "@/lib/chat/pending";
import { useAuth, useAuthReady } from "@/components/Providers/AllProviders";
import { Button } from "@/components/Shad-UI/button";
import { ButlerMark } from "@/components/Custom-UI/Butler/ButlerMark";
import {
  ChatComposer,
  type ChatComposerHandle,
  type ComposerMessage,
} from "./_components/chat-composer";

// Starting points, two menswear and two womenswear (see Photos/CREDITS.md).
const PROMPTS = [
  {
    title: "Wedding guest looks",
    prompt: "I have a wedding coming up. Show me dresses I could wear as a guest.",
    image: "/Photos/categories/dresses.jpg",
    alt: "Woman in a green and white ankara dress and matching head wrap against a yellow wall",
    position: "50% 30%",
  },
  {
    title: "A kaftan for Friday",
    prompt: "Find me a kaftan I could wear on Friday.",
    image: "/Photos/mosaic/kaftan-fila.jpg",
    alt: "Man in a white kaftan and fila cap, arms folded",
    position: "50% 25%",
  },
  {
    title: "What’s on soon",
    prompt: "What fashion events are coming up?",
    image: "/Photos/home/tile-butler.jpg",
    alt: "Woman in white cat-eye sunglasses against a teal sky",
    position: "50% 40%",
  },
  {
    title: "Bold matching sets",
    prompt: "Show me matching sets in bold prints.",
    image: "/Photos/categories/sets.jpg",
    alt: "Man in a pink and green striped print shirt and trouser set",
    position: "50% 22%",
  },
] as const;

const Butler = () => {
  const router = useTransitionRouter();
  const userSession = useAuth();
  const authReady = useAuthReady();
  // Made up front so photos added here are filed under the chat they start.
  const [chatId] = useState(() => newId());
  const [starting, setStarting] = useState(false);
  const composerRef = useRef<ChatComposerHandle>(null);

  const start = useCallback(
    (message: ComposerMessage) => {
      if (starting) return;
      setStarting(true);
      savePendingMessage(chatId, message);
      router.push(`/butler/${chatId}`);
    },
    [starting, chatId, router],
  );

  const pick = (prompt: string) => {
    if (!userSession) {
      router.push("/auth/login");
      return;
    }
    start({ text: prompt, files: [] });
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center px-4 pt-24 pb-8 md:pt-28">
      <div className="flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 md:gap-10">
        <div className="flex flex-col items-center gap-4 text-center">
          <ButlerMark
            size={44}
            thinking={starting}
            title="Butler"
            className="animate-rise-in"
          />
          <h1 className="animate-rise-in font-display text-4xl leading-[1.02] font-semibold tracking-tight text-balance [animation-delay:60ms] md:text-6xl">
            How can I be of service?
          </h1>
          <p className="animate-rise-in max-w-md text-balance text-neutral-600 [animation-delay:120ms] dark:text-neutral-400">
            Ask about pieces, brands and events on Drape, or show me a photo and
            I’ll find something like it.
          </p>
        </div>

        <div className="animate-rise-in flex w-full flex-col items-center gap-3 [animation-delay:180ms]">
          {!authReady ? (
            // Holds the composer's space until we know who's here.
            <div className="h-[104px] w-full" />
          ) : !userSession ? (
            // /api/chat only answers signed-in users.
            <div className="flex w-full flex-col items-center gap-4 rounded-[26px] border border-dashed border-neutral-300 px-6 py-8 text-center dark:border-neutral-800">
              <p className="max-w-sm text-neutral-600 dark:text-neutral-400">
                Log in to chat with Butler. Your conversations are saved to your
                profile so you can pick them up later.
              </p>
              <Button asChild className="rounded-full px-6 transition-transform active:scale-[0.97]">
                <Link href="/auth/login">Log in</Link>
              </Button>
            </div>
          ) : (
            <>
              <ChatComposer
                ref={composerRef}
                chatId={chatId}
                onSubmit={start}
                autoFocus
              />
              <button
                type="button"
                onClick={() => composerRef.current?.openFilePicker()}
                className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-neutral-600 transition-[background-color,color,transform,scale] duration-150 ease-out hover:bg-neutral-200/60 hover:text-neutral-900 active:scale-[0.97] dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
              >
                <Camera className="size-4" />
                Find pieces like a photo
              </button>
            </>
          )}
        </div>

        <ul className="grid w-full grid-cols-2 gap-3 md:grid-cols-4">
          {PROMPTS.map((item, index) => (
            <li key={item.title}>
              <button
                type="button"
                onClick={() => pick(item.prompt)}
                disabled={starting}
                style={{ animationDelay: `${240 + index * 60}ms` }}
                className="group/prompt animate-card-in flex w-full flex-col overflow-hidden rounded-2xl border border-lightLine bg-lightSurface text-left transition-[transform,scale,border-color] duration-150 ease-out hover:border-neutral-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 disabled:cursor-wait dark:border-darkLine dark:bg-darkSurface dark:hover:border-neutral-700"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-neutral-100 md:aspect-4/5 dark:bg-neutral-900">
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 768px) 50vw, 180px"
                    style={{ objectPosition: item.position }}
                    className="object-cover transition-transform duration-700 ease-out [@media(hover:hover)]:group-hover/prompt:scale-[1.05]"
                  />
                </div>
                <div className="flex items-start justify-between gap-2 p-3">
                  <span className="text-sm leading-snug font-medium">{item.title}</span>
                  <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-neutral-400 transition-[transform,translate,color] duration-200 ease-out group-hover/prompt:-translate-y-0.5 group-hover/prompt:translate-x-0.5 group-hover/prompt:text-neutral-900 dark:group-hover/prompt:text-white" />
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {userSession && (
        <p className="mt-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
          Your chats are saved, so you can pick any of them up later.
        </p>
      )}
    </div>
  );
};

export default Butler;
