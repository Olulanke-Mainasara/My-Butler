import { Article } from "@/types/system-types/Article";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { buildItemSlugId, convertRawDateToReadableDate } from "@/lib/utils";
import UserAvatar from "../Avatar/UserAvatar";
import ProductImageFallback from "../Placeholders/ProductImageFallback";

function Byline({ item }: { item: Article }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm text-neutral-500">
      <span>
        {item.created_at ? convertRawDateToReadableDate(item.created_at) : "Unpublished"}
      </span>
      {item.reading_time_minutes ? (
        <>
          <span aria-hidden="true">·</span>
          <span>{item.reading_time_minutes} min read</span>
        </>
      ) : null}
    </p>
  );
}

/**
 * A story: a wide photo, then the date and reading time, the headline in
 * the display face, a line of the standfirst and the author. The
 * "carousel" form sets the headline over the photo instead.
 */
export default function ArticleCard({
  item,
  form,
}: {
  item?: Article;
  form?: "static" | "carousel";
}) {
  const pathname = usePathname();

  if (!item) return null;

  const href = pathname.startsWith("/brand-dashboard")
    ? `/brand-dashboard/articles/${buildItemSlugId(item.slug, item.id)}`
    : `/news/${buildItemSlugId(item.slug, item.id)}`;

  const photo = item.display_image ? (
    <Image
      src={item.display_image}
      alt={item.title}
      fill
      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 25vw"
      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
    />
  ) : (
    <ProductImageFallback compact />
  );

  if (form === "carousel") {
    return (
      <Link
        href={href}
        prefetch={false}
        className="group relative block h-full overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900"
      >
        {photo}
        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 space-y-1.5 p-5 text-white">
          <p className="text-sm text-neutral-300">
            {item.created_at ? convertRawDateToReadableDate(item.created_at) : "Unpublished"}
          </p>
          <p className="line-clamp-2 font-display text-2xl font-semibold leading-tight tracking-tight">
            {item.title}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link href={href} prefetch={false} className="group flex flex-col gap-4">
      <div className="relative aspect-16/10 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900">
        {photo}
      </div>
      <div className="space-y-2">
        <Byline item={item} />
        <p className="flex items-start gap-1.5 font-display text-xl font-semibold leading-snug tracking-tight md:text-2xl">
          <span className="line-clamp-2 decoration-1 underline-offset-4 group-hover:underline">
            {item.title}
          </span>
          <ArrowUpRight className="mt-1 size-4 shrink-0 opacity-0 transition-[opacity,transform,translate] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
        </p>
        {item.description && (
          <p className="line-clamp-2 text-sm text-neutral-600 dark:text-neutral-400">
            {item.description}
          </p>
        )}
        {item.author && (
          <p className="flex items-center gap-2 pt-1 text-sm">
            <UserAvatar name={item.author} size={22} />
            {item.author}
          </p>
        )}
      </div>
    </Link>
  );
}
