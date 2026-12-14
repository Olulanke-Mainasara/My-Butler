"use client";

import Image from "next/image";
import { Link, useTransitionRouter } from "next-view-transitions";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "@/components/Providers/AllProviders";
import { ButlerMark } from "@/components/Custom-UI/Butler/ButlerMark";
import { savePendingMessage } from "@/lib/chat/pending";
import { cn, newId } from "@/lib/utils";
import ButlerPhoto from "@/public/Photos/home/butler-panel.jpg";

// Two of Butler's own starter prompts (see app/butler/page.tsx), one
// menswear and one womenswear. Tapping one starts that chat.
const PROMPTS = [
  "Find me a kaftan I could wear on Friday.",
  "I have a wedding coming up. Show me dresses I could wear as a guest.",
];

// Matches the photo's studio backdrop, so the copy panel under the photo on
// smaller screens reads as part of the same picture.
const BACKDROP = "bg-[#fbe6c4]";

function PromptBubbles({ onAsk, className }: { onAsk: (text: string) => void; className?: string }) {
  return (
    <div className={cn("flex flex-col items-end gap-2", className)}>
      {PROMPTS.map((prompt) => (
        <button
          key={prompt}
          type="button"
          onClick={() => onAsk(prompt)}
          className="max-w-72 rounded-2xl rounded-br-md bg-white px-4 py-2.5 text-left text-sm text-neutral-950 shadow-sm transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.97]"
        >
          <span className="sr-only">Ask Butler: </span>
          {prompt}
        </button>
      ))}
    </div>
  );
}

/**
 * Full-width Butler invitation that closes the homepage. On large screens the
 * copy sits on the photo's plain backdrop; below that the copy comes first
 * and the photo runs to the panel's bottom edge, on a matching colour.
 */
export default function ButlerPanel() {
  const user = useAuth();
  const router = useTransitionRouter();

  // Same hand-off as the /butler starter prompts: the message waits in
  // sessionStorage until the new chat page opens and sends it.
  const ask = (text: string) => {
    if (!user) {
      router.push("/auth/login");
      return;
    }
    const chatId = newId();
    savePendingMessage(chatId, { text, files: [] });
    router.push(`/butler/${chatId}`);
  };

  return (
    <section className="px-4 md:px-5">
      <div
        className={cn(
          "relative flex flex-col overflow-hidden rounded-3xl text-neutral-950 lg:block lg:h-[clamp(34rem,46vw,46rem)]",
          BACKDROP,
        )}
      >
        <div className="relative order-last aspect-4/3 sm:aspect-video lg:absolute lg:inset-0 lg:order-none lg:aspect-auto">
          <Image
            src={ButlerPhoto}
            alt="A woman leans on a man's shoulder as they look at his phone together"
            fill
            placeholder="blur"
            sizes="(max-width: 767px) 100vw, 95vw"
            className="object-cover object-[62%_0%] lg:object-top"
          />
        </div>

        {/* On large screens, a short exchange floats in the empty corner
            beside the couple. */}
        <div className="absolute top-10 right-6 hidden w-64 flex-col gap-2 lg:flex xl:top-14 xl:right-12 xl:w-80">
          <PromptBubbles onAsk={ask} />
          <div className="flex items-center gap-2.5 self-start rounded-2xl rounded-bl-md bg-neutral-950 px-4 py-2.5 text-sm text-white">
            <ButlerMark size={18} thinking />
            Looking through Drape for you…
          </div>
        </div>

        <div className="relative flex flex-col gap-5 p-6 sm:p-10 lg:absolute lg:inset-y-0 lg:left-0 lg:w-[34%] lg:justify-center lg:p-12 xl:p-16">
          <ButlerMark size={36} title="Butler" />
          <h2 className="text-4xl font-semibold leading-[0.95] tracking-tight text-balance sm:text-5xl xl:text-6xl">
            Not sure what to wear? Ask Butler.
          </h2>
          <p className="max-w-sm text-neutral-700">
            Butler knows every piece, brand and event on Drape. Ask in your own
            words, or send a photo and it&apos;ll find something like it.
          </p>

          <PromptBubbles onAsk={ask} className="items-start lg:hidden" />

          <Link
            href="/butler"
            className="group inline-flex w-fit items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 font-medium text-white transition-transform duration-150 ease-out active:scale-[0.97]"
          >
            Chat with Butler
            <ArrowUpRight className="size-4 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
