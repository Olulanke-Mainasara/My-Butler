import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowUpRight, Star } from "lucide-react";
import { Product } from "@/types/system-types/Product";
import { usePathname } from "next/navigation";
import { buildItemSlugId, cn, convertRawPriceToReadablePrice } from "@/lib/utils";
import ProductImageFallback from "../Placeholders/ProductImageFallback";

const LOW_STOCK = 5;

function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) {
    return (
      <span className="rounded-full bg-black px-2.5 py-1 text-xs font-medium text-white">
        Sold out
      </span>
    );
  }
  if (stock <= LOW_STOCK) {
    return (
      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-black">
        Only {stock} left
      </span>
    );
  }
  return null;
}

/**
 * A product in a grid: the photo in a calm frame with the name and price
 * underneath. On hover the second photo, when there is one, fades in.
 * The "carousel" form is a full-bleed photo with the details over a scrim.
 */
export default function ProductCard({
  item,
  form,
}: {
  item?: Product;
  form?: "static" | "carousel";
}) {
  const pathname = usePathname();

  if (!item) return null;

  const href = pathname.startsWith("/brand-dashboard")
    ? `/brand-dashboard/products/${buildItemSlugId(item.slug, item.id)}`
    : `/shop/${buildItemSlugId(item.slug, item.id)}`;
  const [first, second] = item.product_images ?? [];
  const soldOut = item.stock_quantity <= 0;

  if (form === "carousel") {
    return (
      <Link
        href={href}
        prefetch={false}
        className="group relative block h-full overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900"
      >
        {first ? (
          <Image
            src={first}
            alt={item.name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <ProductImageFallback name={item.name} compact />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute left-3 top-3">
          <StockBadge stock={item.stock_quantity} />
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-medium md:text-2xl">{item.name}</p>
            <p className="text-sm text-neutral-200 tabular-nums">
              {convertRawPriceToReadablePrice(item.price)}
            </p>
          </div>
          <ArrowUpRight className="size-5 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </div>
      </Link>
    );
  }

  return (
    <Link href={href} prefetch={false} className="group block">
      <div className="relative aspect-4/5 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900">
        {first ? (
          <>
            <Image
              src={first}
              alt={item.name}
              fill
              sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
              className={cn(
                "object-cover transition-[transform,scale,opacity] duration-700 ease-out group-hover:scale-[1.03]",
                second && "group-hover:opacity-0",
                soldOut && "grayscale-[60%]",
              )}
            />
            {second && (
              <Image
                src={second}
                alt=""
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
                className="object-cover opacity-0 transition-[transform,scale,opacity] duration-700 ease-out group-hover:scale-[1.03] group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <ProductImageFallback name={item.name} />
        )}

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          <StockBadge stock={item.stock_quantity} />
          {item.free_shipping && !soldOut && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-black">
              Free delivery
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium underline-offset-4 decoration-1 group-hover:underline">
            {item.name}
          </p>
          {item.rating != null && item.reviews_count ? (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-neutral-500">
              <Star className="size-3 fill-current" />
              {item.rating.toFixed(1)} ({item.reviews_count})
            </p>
          ) : null}
        </div>
        <p className="shrink-0 tabular-nums">{convertRawPriceToReadablePrice(item.price)}</p>
      </div>
    </Link>
  );
}
