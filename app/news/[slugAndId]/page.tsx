"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowLeft, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/Shad-UI/button";
import { getArticle } from "@/lib/data/fetches";
import { convertRawDateToReadableDate, getItemId } from "@/lib/utils";
import { usePathname } from "next/navigation";
import AddToBookmarks from "@/components/Custom-UI/Buttons/AddToBookmarks";
import { Markdown } from "@/app/butler/[chat]/markdown";
import { ItemUnavailable } from "@/components/Custom-UI/Placeholders/ItemUnavailable";
import { ArticleSkeleton } from "@/components/Custom-UI/Skeletons/ArticleSkeleton";
import UserAvatar from "@/components/Custom-UI/Avatar/UserAvatar";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";

/**
 * A thin bar under the navbar that fills as the reader scrolls. It's
 * scaled with a transform from a scroll listener, so reading never
 * re-renders the article.
 */
function ReadingProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <div aria-hidden="true" className="fixed inset-x-0 top-16 z-40 h-0.5">
      <div
        ref={barRef}
        className="h-full origin-left scale-x-0 bg-brandLight dark:bg-brandDark"
      />
    </div>
  );
}

async function shareArticle(title: string) {
  const url = window.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch {
    // Closing the share sheet rejects; nothing to tell the reader.
  }
}

export default function ArticlePage() {
  const pathname = usePathname();
  const articleId = getItemId(pathname.split("/").pop() || "");

  const { data: article, isError } = useQuery(getArticle(articleId || ""), {
    enabled: !!articleId,
  });

  // isError has to be checked before !article: a failed query leaves it
  // undefined, so checking !article first would show "Loading" forever.
  if (!articleId || isError) {
    return (
      <ItemUnavailable
        title="This story isn't available"
        backHref="/news"
        backLabel="Back to news"
      />
    );
  }

  if (!article) return <ArticleSkeleton />;

  return (
    <article className="px-4 pt-24 pb-20 md:px-5">
      <ReadingProgress />

      <header className="mx-auto max-w-3xl space-y-6 animate-rise-in">
        <Link
          href="/news"
          className="group inline-flex items-center gap-1.5 text-sm text-neutral-500 transition-colors hover:text-current"
        >
          <ArrowLeft className="size-4 transition-transform duration-200 ease-out group-hover:-translate-x-0.5" />
          News
        </Link>

        {article.tags && article.tags.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {article.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full bg-neutral-100 px-3 py-1 text-sm dark:bg-neutral-900"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}

        <h1 className="text-4xl font-semibold leading-[1.02] tracking-tight md:text-6xl">
          {article.title}
        </h1>

        {article.description && (
          <p className="text-xl leading-relaxed text-neutral-600 md:text-2xl dark:text-neutral-400">
            {article.description}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-y py-4">
          <div className="flex items-center gap-3">
            <UserAvatar name={article.author} size={40} />
            <div className="text-sm leading-tight">
              <p className="font-medium">{article.author ?? "Drape"}</p>
              <p className="text-neutral-500">
                {article.created_at ? convertRawDateToReadableDate(article.created_at) : "Unpublished"}
                {article.reading_time_minutes ? ` · ${article.reading_time_minutes} min read` : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Share this story"
              onClick={() => shareArticle(article.title)}
              className="size-12 rounded-full bg-transparent transition-transform active:scale-90 dark:bg-transparent"
            >
              <Link2 className="size-5" />
            </Button>
            <AddToBookmarks item={article} targetType="article" />
          </div>
        </div>
      </header>

      {article.display_image && (
        <div
          className="relative mx-auto mt-10 aspect-video max-w-5xl overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-900 animate-rise-in"
          style={{ animationDelay: "120ms" }}
        >
          <Image
            src={article.display_image}
            alt={article.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="object-cover"
          />
        </div>
      )}

      <div className="mx-auto mt-12 max-w-2xl text-lg leading-relaxed [&_p]:my-5">
        <Markdown>{article.content}</Markdown>
      </div>

      <aside className="mx-auto mt-16 flex max-w-2xl items-start gap-4 rounded-2xl border p-6">
        <UserAvatar name={article.author} size={56} />
        <div className="space-y-1">
          <p className="text-sm text-neutral-500">Written by</p>
          <p className="text-lg font-semibold">{article.author ?? "Drape"}</p>
          {article.author_bio && (
            <p className="leading-relaxed text-neutral-600 dark:text-neutral-400">
              {article.author_bio}
            </p>
          )}
        </div>
      </aside>
    </article>
  );
}
