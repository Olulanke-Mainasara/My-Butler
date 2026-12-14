import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowUpRight } from "lucide-react";
import { Collection } from "@/types/system-types/Collection";
import { buildItemSlugId } from "@/lib/utils";
import { usePathname } from "next/navigation";
import ProductImageFallback from "../Placeholders/ProductImageFallback";

/**
 * A collection as a tall lookbook frame: the cover photo with the name over
 * a shade that rises from the bottom.
 */
export default function CollectionCard({ item }: { item?: Collection }) {
  const pathname = usePathname();

  if (!item) return null;

  const href = pathname.startsWith("/brand-dashboard")
    ? `/brand-dashboard/collections/${buildItemSlugId(item.slug, item.id)}`
    : `/collections/${buildItemSlugId(item.slug, item.id)}`;

  return (
    <Link
      href={href}
      prefetch={false}
      className="group relative block aspect-3/4 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900"
    >
      {item.display_image ? (
        <Image
          src={item.display_image}
          alt={item.name}
          fill
          sizes="(max-width: 767px) 100vw, (max-width: 1200px) 33vw, 25vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <ProductImageFallback compact />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 space-y-1 p-5 text-white">
        {item.category && (
          <p className="text-sm text-neutral-300">{item.category}</p>
        )}
        {/* The arrow shares the name's row so the two stay level, even while
            the description below slides open on hover. */}
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 font-display text-2xl font-semibold leading-tight tracking-tight md:text-3xl">
            {item.name}
          </p>
          <ArrowUpRight className="size-6 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </div>
        {item.description && (
          <p className="line-clamp-2 max-h-0 text-sm text-neutral-300 opacity-0 transition-all duration-500 ease-out group-hover:max-h-12 group-hover:opacity-100">
            {item.description}
          </p>
        )}
      </div>
    </Link>
  );
}
