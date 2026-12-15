"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import {
  buildItemSlugId,
  cn,
  convertRawPriceToReadablePrice,
} from "@/lib/utils";
import ProductImageFallback from "@/components/Custom-UI/Placeholders/ProductImageFallback";

type ProductResult = {
  id: string;
  slug: string;
  name: string;
  price: number;
  stock_quantity: number;
  product_images: string[] | null;
};

type CollectionResult = {
  id: string;
  slug: string;
  name: string;
  display_image: string | null;
};

type EventResult = {
  id: string;
  slug: string;
  title: string;
  start_date: string;
  location: string | null;
  is_virtual: boolean;
  display_image: string | null;
};

type BrandResult = {
  id: string;
  name: string;
  location: string | null;
  profile_picture: string | null;
};

const LOW_STOCK = 5;
const STAGGER_MS = 60;

/**
 * A row of result cards that scrolls sideways. On a pointer device, arrow
 * buttons appear when there's more to see, since a mouse wheel only
 * scrolls up and down.
 */
function ResultRow({ children }: { children: React.ReactNode }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    setEdges({
      start: row.scrollLeft > 4,
      end: row.scrollLeft + row.clientWidth < row.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [measure]);

  const scrollBy = (direction: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="group/row relative">
      <div
        ref={rowRef}
        onScroll={measure}
        className="scrollbar-none -mx-1 flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto overscroll-x-contain px-1 py-1"
      >
        {children}
      </div>
      {(["start", "end"] as const).map((side) => (
        <button
          key={side}
          type="button"
          aria-label={side === "start" ? "Previous results" : "More results"}
          onClick={() => scrollBy(side === "start" ? -1 : 1)}
          tabIndex={edges[side] ? 0 : -1}
          className={cn(
            "absolute top-[calc(50%-1.5rem)] hidden size-8 -translate-y-1/2 items-center justify-center rounded-full border border-lightLine bg-lightSurface text-neutral-900 shadow-sm transition-[opacity,scale,translate] duration-200 ease-out active:scale-90 dark:border-darkLine dark:bg-darkSurface dark:text-neutral-100 [@media(hover:hover)_and_(pointer:fine)]:flex",
            side === "start" ? "-left-3" : "-right-3",
            edges[side]
              ? "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
              : "pointer-events-none scale-90 opacity-0",
          )}
        >
          {side === "start" ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
        </button>
      ))}
    </div>
  );
}

function ResultCard({
  href,
  image,
  title,
  subtitle,
  badge,
  index,
  animate,
  round = false,
}: {
  href: string;
  image: string | null;
  title: string;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  index: number;
  /** Stagger in: only for results that just arrived, not reloaded chats. */
  animate: boolean;
  /** Brands show their logo, which reads better smaller and centred. */
  round?: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      style={animate ? { animationDelay: `${index * STAGGER_MS}ms` } : undefined}
      className={cn(
        "group/card flex w-40 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-lightLine bg-lightSurface transition-[transform,scale,border-color] duration-150 ease-out hover:border-neutral-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 sm:w-44 dark:border-darkLine dark:bg-darkSurface dark:hover:border-neutral-700",
        animate && "animate-card-in",
      )}
    >
      <div className="relative aspect-4/5 w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900">
        {image ? (
          round ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative size-24 overflow-hidden rounded-full ring-1 ring-black/5 transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover/card:scale-[1.04] dark:ring-white/10">
                <Image src={image} alt={title} fill sizes="96px" className="object-cover" />
              </div>
            </div>
          ) : (
            <Image
              src={image}
              alt={title}
              fill
              sizes="176px"
              className="object-cover transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover/card:scale-[1.04]"
            />
          )
        ) : (
          <ProductImageFallback name={title} compact />
        )}
        {badge && <div className="absolute left-2 top-2">{badge}</div>}
      </div>
      <div className="flex items-start justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{title}</p>
          {subtitle && (
            <div className="mt-0.5 truncate text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
              {subtitle}
            </div>
          )}
        </div>
        <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-neutral-400 transition-[transform,translate,color] duration-200 ease-out group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5 group-hover/card:text-neutral-900 dark:group-hover/card:text-white" />
      </div>
    </Link>
  );
}

function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) {
    return (
      <span className="rounded-full bg-black px-2 py-0.5 text-[11px] font-medium text-white">
        Sold out
      </span>
    );
  }
  if (stock <= LOW_STOCK) {
    return (
      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-black">
        Only {stock} left
      </span>
    );
  }
  return null;
}

export function ProductResults({
  products,
  animate,
}: {
  products: ProductResult[];
  animate: boolean;
}) {
  return (
    <ResultRow>
      {products.map((product, index) => (
        <ResultCard
          key={product.id}
          index={index}
          animate={animate}
          href={`/shop/${buildItemSlugId(product.slug, product.id)}`}
          image={product.product_images?.[0] ?? null}
          title={product.name}
          subtitle={convertRawPriceToReadablePrice(product.price)}
          badge={<StockBadge stock={product.stock_quantity} />}
        />
      ))}
    </ResultRow>
  );
}

export function CollectionResults({
  collections,
  animate,
}: {
  collections: CollectionResult[];
  animate: boolean;
}) {
  return (
    <ResultRow>
      {collections.map((collection, index) => (
        <ResultCard
          key={collection.id}
          index={index}
          animate={animate}
          href={`/collections/${buildItemSlugId(collection.slug, collection.id)}`}
          image={collection.display_image}
          title={collection.name}
          subtitle="Collection"
        />
      ))}
    </ResultRow>
  );
}

const eventDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

export function EventResults({
  events,
  animate,
}: {
  events: EventResult[];
  animate: boolean;
}) {
  return (
    <ResultRow>
      {events.map((event, index) => (
        <ResultCard
          key={event.id}
          index={index}
          animate={animate}
          href={`/events/${buildItemSlugId(event.slug, event.id)}`}
          image={event.display_image}
          title={event.title}
          subtitle={[
            eventDate(event.start_date),
            event.is_virtual ? "Online" : event.location,
          ]
            .filter(Boolean)
            .join(" · ")}
        />
      ))}
    </ResultRow>
  );
}

export function BrandResults({
  brands,
  animate,
}: {
  brands: BrandResult[];
  animate: boolean;
}) {
  return (
    <ResultRow>
      {brands.map((brand, index) => (
        <ResultCard
          key={brand.id}
          index={index}
          animate={animate}
          round
          href={`/brands/${brand.id}`}
          image={brand.profile_picture}
          title={brand.name}
          subtitle={
            brand.location ? (
              <span className="flex items-center gap-1">
                <MapPin className="size-3 shrink-0" />
                <span className="truncate">{brand.location}</span>
              </span>
            ) : (
              "Brand"
            )
          }
        />
      ))}
    </ResultRow>
  );
}
